/* The schema: every table, index, view and trigger of the database, kept as the rows of an
   ordinary table b-tree, sqlite_schema, whose root is page 1. File format
   (sqlite.org/fileformat2.html), "Storage Of The SQL Database Schema". */
#ifndef MINISQL_SCHEMA_H
#define MINISQL_SCHEMA_H
#include "file.h"

/* One row of sqlite_schema: its five columns. */
struct entry {
    char *type;             /* "table", "index", "view" or "trigger" */
    char *name;
    char *tbl_name;         /* the table it belongs to: its own name for a table or view */
    uint32_t rootpage;      /* where its b-tree starts; 0 for a view or a trigger */
    char *sql;              /* the CREATE statement as written; NULL for an automatic index */
};

/* The schema in memory, read once per run: its rows in rowid order, and a hash table that
   finds a table or view by name (open addressing: a slot holds 1 + the row's index, or 0). */
struct schema {
    struct entry *rows;
    unsigned count, room;
    unsigned *slots;
    unsigned nslots;        /* a power of two, at least twice the names in it */
    unsigned names;
};

/* Reads every row of sqlite_schema into s. Returns NULL, or what is wrong. */
const char *schema_read(struct db *db, struct schema *s);

/* The table or view called name, whatever the case of its ASCII letters, or NULL. */
const struct entry *schema_find(const struct schema *s, const char *name);

/* Adds a row (the strings are copied). Tables and views also go in the hash table. */
const char *schema_add(struct schema *s, const char *type, const char *name, const char *tbl_name,
                       uint32_t rootpage, const char *sql);

void schema_free(struct schema *s);

/* 1 if a and b are the same name: equal, but for the case of ASCII letters (sqlite3StrICmp). */
int same_name(const char *a, const char *b);

#endif
