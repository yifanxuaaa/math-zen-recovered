/* minisql: a small SQLite, built one lesson at a time. */
#include "file.h"
#include "btree.h"
#include "record.h"
#include "schema.h"
#include "trace.h"
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* The first 16 lines of sqlite3's .dbinfo: everything read from the header. */
static void dbinfo(const struct db *db) {
    static const char *encodings[] = {"", " (utf8)", " (utf16le)", " (utf16be)"};
    const struct db_header *h = &db->header;
    printf("%-20s %u\n", "database page size:", h->page_size);
    printf("%-20s %u\n", "write format:", h->write_format);
    printf("%-20s %u\n", "read format:", h->read_format);
    printf("%-20s %u\n", "reserved bytes:", h->reserved);
    printf("%-20s %u\n", "file change counter:", h->change_counter);
    printf("%-20s %u\n", "database page count:", h->page_count);
    printf("%-20s %u\n", "freelist page count:", h->freelist_count);
    printf("%-20s %u\n", "schema cookie:", h->schema_cookie);
    printf("%-20s %u\n", "schema format:", h->schema_format);
    printf("%-20s %u\n", "default cache size:", h->cache_size);
    printf("%-20s %u\n", "autovacuum top root:", h->autovacuum_root);
    printf("%-20s %u\n", "incremental vacuum:", h->incremental_vacuum);
    printf("%-20s %u%s\n", "text encoding:", h->text_encoding, h->text_encoding <= 3 ? encodings[h->text_encoding] : "");
    printf("%-20s %u\n", "user version:", h->user_version);
    printf("%-20s %u\n", "application id:", h->application_id);
    printf("%-20s %u\n", "software version:", h->sqlite_version);
}

/* .rows ROOT: on each leaf, every cell is decoded and printed as "rowid,value,value...". */
static const char *print_rows(struct cursor *c, struct frame *f, void *arg) {
    (void)arg;
    if (f->type != LEAF_TABLE) return NULL;            /* interior pages hold no rows */
    for (unsigned i = 0; i < f->cells; i++) {
        struct row r;
        const char *err = btree_row(c, f, i, &r);
        if (err) return err;
        printf("%" PRId64, r.rowid);
        err = record_print(r.payload, r.len);
        putchar('\n');
        if (err) return err;
    }
    return NULL;
}

/* .count ROOT: adds up the cell counts in the leaves' headers, and decodes no cell. */
static const char *count_rows(struct cursor *c, struct frame *f, void *arg) {
    (void)c;
    if (f->type == LEAF_TABLE) *(uint64_t *)arg += f->cells;
    return NULL;
}

/* .tree ROOT: one line per page, indented by its depth, with the children of interior pages. */
static const char *print_page(struct cursor *c, struct frame *f, void *arg) {
    (void)arg;
    printf("%*spage %u: %s, %u cell%s", 2 * (c->depth - 1), "", f->pgno,
           f->type == LEAF_TABLE ? "leaf" : "interior", f->cells, f->cells == 1 ? "" : "s");
    if (f->type == INTERIOR_TABLE) {
        fputs(", children", stdout);
        for (unsigned i = 0; i <= f->cells; i++) printf(" %u", btree_child(c, f, i));
    }
    putchar('\n');
    return NULL;
}

/* .tables: the names of the tables and views, sorted byte by byte, in as many columns of
   the widest name as fit in 80 characters, filled top to bottom, as sqlite3 prints them.
   Names that start with "sqlite_" belong to SQLite itself and are left out. */
static int by_bytes(const void *a, const void *b) { return strcmp(*(char *const *)a, *(char *const *)b); }

static const char *tables(const struct schema *s) {
    const char **names = malloc((s->count + 1) * sizeof *names);
    if (names == NULL) return "out of memory";
    unsigned n = 0;
    int width = 0;
    for (unsigned i = 0; i < s->count; i++) {
        const char *name = s->rows[i].name, *type = s->rows[i].type;
        char head[8];
        snprintf(head, sizeof head, "%s", name);        /* its first 7 bytes */
        if ((strcmp(type, "table") != 0 && strcmp(type, "view") != 0) || same_name(head, "sqlite_")) continue;
        names[n++] = name;
        if ((int)strlen(name) > width) width = (int)strlen(name);
    }
    qsort(names, n, sizeof *names, by_bytes);
    unsigned columns = 80 / (width + 2) > 0 ? 80 / (width + 2) : 1;
    unsigned lines = (n + columns - 1) / columns;
    for (unsigned i = 0; i < lines; i++) {
        for (unsigned j = i; j < n; j += lines) printf("%s%-*s", j < lines ? "" : "  ", width, names[j]);
        putchar('\n');
    }
    free(names);
    return NULL;
}

/* .schema [NAME]: the CREATE statement of each row, in rowid order, or only of the rows that
   belong to table NAME (its indexes and triggers too). sqlite3 adds IF NOT EXISTS to a table
   whose name is quoted. Automatic indexes have no statement. */
static void print_schema(const struct schema *s, const char *name) {
    if (name && (same_name(name, "sqlite_schema") || same_name(name, "sqlite_master")))
        printf("CREATE TABLE %s (\n  type text,\n  name text,\n  tbl_name text,\n"
               "  rootpage integer,\n  sql text\n);\n", name);   /* it is in no row: page 1 */
    for (unsigned i = 0; i < s->count; i++) {
        const struct entry *e = &s->rows[i];
        if (e->sql == NULL || (name && !same_name(e->tbl_name, name))) continue;
        if (strncmp(e->sql, "CREATE TABLE ", 13) == 0 && (e->sql[13] == '"' || e->sql[13] == '\''))
            printf("CREATE TABLE IF NOT EXISTS %s;\n", e->sql + 13);
        else
            printf("%s;\n", e->sql);
    }
}

/* Text in UTF-16 (header byte 56: 2 or 3, the low 2 bits as in sqlite3). 0 is a file with
   no table yet, whose text will be UTF-8. */
static int utf16(const struct db *db) { return (db->header.text_encoding & 3) >= 2; }

/* .rows, .count and .tree: walk the table b-tree whose root is page root. */
static const char *walk(struct db *db, const char *command, uint32_t root) {
    if (strcmp(command, ".count") == 0) {
        uint64_t n = 0;
        const char *err = btree_walk(db, root, count_rows, &n);
        if (err == NULL) printf("%" PRIu64 "\n", n);
        return err;
    }
    if (strcmp(command, ".tree") == 0) return btree_walk(db, root, print_page, NULL);
    if (utf16(db)) return "this database stores text as UTF-16; minisql reads UTF-8 databases only";
    return btree_walk(db, root, print_rows, NULL);
}

/* .rows, .count and .tree TABLE: TABLE is a table's name, found in the schema, or, as in
   Lesson 3, the number of its root page. */
static const char *table(struct db *db, const struct schema *s, const char *command, const char *arg) {
    static char why[200];
    if (*arg >= '0' && *arg <= '9') {                   /* a page number */
        char *rest;
        unsigned long root = strtoul(arg, &rest, 10);
        if (*rest != '\0' || root < 1 || root > db->page_count) {
            snprintf(why, sizeof why, "no page %s: the file has pages 1 to %u", arg, db->page_count);
            return why;
        }
        return walk(db, command, (uint32_t)root);
    }
    const struct entry *e = schema_find(s, arg);        /* a table or a view */
    if (e == NULL) {
        snprintf(why, sizeof why, "no such table: %s", arg);
        return why;
    }
    if (e->rootpage == 0) {                             /* no b-tree: a view, or a virtual table */
        snprintf(why, sizeof why, "%s is a %s: it has no b-tree in this file (its root page is 0)",
                 e->name, strcmp(e->type, "view") == 0 ? "view" : "virtual table");
        return why;
    }
    const char *err = walk(db, command, e->rootpage);
    if (err && strstr(err, INDEX_ROOT)) {               /* a table whose root is an index b-tree */
        snprintf(why, sizeof why, "%s is a WITHOUT ROWID table: its rows are in an index b-tree "
                 "(page %u), and minisql reads table b-trees only", e->name, e->rootpage);
        return why;
    }
    return err;
}

/* Runs one command. The schema is read once, and only by the commands that need it. */
static const char *run(struct db *db, const char *command, const char *arg) {
    static char why[80];
    int is_walk = arg && (strcmp(command, ".rows") == 0 || strcmp(command, ".count") == 0 ||
                          strcmp(command, ".tree") == 0);
    if (strcmp(command, ".dbinfo") == 0 && arg == NULL) {
        dbinfo(db);
        return NULL;
    }
    if (!is_walk && strcmp(command, ".schema") != 0 && (strcmp(command, ".tables") != 0 || arg)) {
        snprintf(why, sizeof why, "unknown command: %s", command);
        return why;
    }
    if (is_walk && *arg >= '0' && *arg <= '9') return table(db, NULL, command, arg);
    if (is_walk && (same_name(arg, "sqlite_schema") || same_name(arg, "sqlite_master")))
        return walk(db, command, 1);                    /* the schema table itself: page 1 */
    if (utf16(db)) return "this database stores text as UTF-16; minisql reads UTF-8 databases only";
    struct schema s;
    const char *err = schema_read(db, &s);
    if (err == NULL && is_walk) err = table(db, &s, command, arg);
    else if (err == NULL && strcmp(command, ".tables") == 0) err = tables(&s);
    else if (err == NULL) print_schema(&s, arg);
    schema_free(&s);
    return err;
}

int main(int argc, char **argv) {
    if (argc < 3 || argc > 4) {
        fprintf(stderr, "usage: minisql FILE COMMAND [ARGUMENT]\n");
        return 1;
    }
    struct db db;
    const char *err = db_open(&db, argv[1]);
    if (err == NULL) err = run(&db, argv[2], argc == 4 ? argv[3] : NULL);
    if (err) fprintf(stderr, "error: %s\n", err);
    db_close(&db);
    return err ? 1 : 0;
}
