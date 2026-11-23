/* The schema: every table, index, view and trigger of the database, kept as the rows of an
   ordinary table b-tree, sqlite_schema, whose root is page 1. File format
   (sqlite.org/fileformat2.html), "Storage Of The SQL Database Schema". */
#ifndef MINISQL_SCHEMA_H
#define MINISQL_SCHEMA_H
#include "file.h"
#include "record.h"

/* One row of sqlite_schema: its five columns. */
struct entry {
    char *type;             /* "table", "index", "view" or "trigger" */
    char *name;
    char *tbl_name;         /* the table it belongs to: its own name for a table or view */
    uint32_t rootpage;      /* where its b-tree starts; 0 for a view or a trigger */
    char *sql;              /* the CREATE statement as written; NULL for an automatic index */
};

/* A hash table of names (open addressing: a slot holds 1 + the row's index, or 0). */
struct names {
    unsigned *slots;
    unsigned nslots;        /* a power of two, at least twice the names in it */
    unsigned count;
};

/* The schema in memory, read once per run: its rows in rowid order, and two hash tables, as
   in SQLite: one finds a table or view by name, the other an index. */
struct schema {
    struct entry *rows;
    unsigned count, room;
    struct names tables, indexes;
};

/* Reads every row of sqlite_schema into s. Returns NULL, or what is wrong. */
const char *schema_read(struct db *db, struct schema *s);

/* The table or view called name, whatever the case of its ASCII letters, or NULL. */
const struct entry *schema_find(const struct schema *s, const char *name);

/* The table or view called name, in *found: NULL, or the message for a name that is not a
   table, or for a view or virtual table, which have no b-tree (root page 0). */
const char *schema_table(const struct schema *s, const char *name, const struct entry **found);

/* err, or for a table whose root page proved to be an index b-tree, the message that it is a
   WITHOUT ROWID table. */
const char *without_rowid(const struct entry *e, const char *err);

/* Adds a row (the strings are copied). Tables and views also go in the hash table. */
const char *schema_add(struct schema *s, const char *type, const char *name, const char *tbl_name,
                       uint32_t rootpage, const char *sql);

void schema_free(struct schema *s);

/* What a table's CREATE statement says about one column. */
struct column {
    char *name;
    int integer;            /* its type is exactly INTEGER, so it may be the rowid */
    char affinity;          /* SQLite's letters: 'A' blob (no type), 'B' text, 'C' numeric,
                               'D' integer, 'E' real */
    int has_default;        /* 1: dflt is its DEFAULT, or NULL; 0: a DEFAULT minisql cannot read */
    struct value dflt;      /* the value a row too short to have this column gets; its bytes
                               are its own (a number is 8 bytes, as a record holds it) */
};

/* A table's columns, in order, and which one is the rowid (-1: none). */
struct table {
    struct column *col;
    unsigned k;
    int ipk;
};

/* A token of SQL, for the small readers of this lesson; Lesson 6 writes the real tokenizer. */
enum { TK_END, TK_WORD, TK_QUOTED, TK_STRING, TK_NUMBER, TK_BLOB, TK_PUNCT, TK_BAD };
struct token {
    int kind;
    const char *z;          /* where it starts in the SQL, */
    unsigned n;             /* and its length */
};

/* 1 if t is this keyword, in any case. */
int token_is(const struct token *t, const char *word);

/* Reads the token at z, after any white space and comments, into t; returns where it ends. */
const char *sql_token(const char *z, struct token *t);

/* A name as a C string, without its quotes: "say ""hi""" is say "hi". NULL: out of memory. */
char *token_name(const struct token *t);

/* Reads the column list of a CREATE TABLE statement into t. Returns NULL, or what it cannot
   read: a statement it does not understand, or a generated column. */
const char *table_columns(const char *sql, struct table *t);
void table_free(struct table *t);

/* 1 if a and b are the same name: equal, but for the case of ASCII letters (sqlite3StrICmp). */
int same_name(const char *a, const char *b);

#endif
