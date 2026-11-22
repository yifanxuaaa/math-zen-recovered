/* minisql: a small SQLite, built one lesson at a time. */
#include "file.h"
#include "btree.h"
#include "record.h"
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

/* .rows, .count and .tree ROOT: walk the table whose root is page ROOT. */
static const char *table(struct db *db, const char *command, const char *arg) {
    static char why[80];
    char *rest;
    unsigned long root = strtoul(arg, &rest, 10);
    if (*arg < '0' || *arg > '9' || *rest != '\0' || root < 1 || root > db->page_count) {
        snprintf(why, sizeof why, "no page %s: the file has pages 1 to %u", arg, db->page_count);
        return why;
    }
    if (strcmp(command, ".count") == 0) {
        uint64_t n = 0;
        const char *err = btree_walk(db, (uint32_t)root, count_rows, &n);
        if (err == NULL) printf("%" PRIu64 "\n", n);
        return err;
    }
    if (strcmp(command, ".tree") == 0) return btree_walk(db, (uint32_t)root, print_page, NULL);
    if (db->header.text_encoding != 1)
        return "this database stores text as UTF-16; minisql reads UTF-8 databases only";
    return btree_walk(db, (uint32_t)root, print_rows, NULL);
}

int main(int argc, char **argv) {
    if (argc < 3 || argc > 4) {
        fprintf(stderr, "usage: minisql FILE COMMAND [ARGUMENT]\n");
        return 1;
    }
    struct db db;
    const char *err = db_open(&db, argv[1]);
    if (err) {
        fprintf(stderr, "error: %s\n", err);
        db_close(&db);
        return 1;
    }
    int status = 0;
    if (strcmp(argv[2], ".dbinfo") == 0 && argc == 3) {
        dbinfo(&db);
    } else if (argc == 4 && (strcmp(argv[2], ".rows") == 0 || strcmp(argv[2], ".count") == 0 ||
                             strcmp(argv[2], ".tree") == 0)) {
        err = table(&db, argv[2], argv[3]);
        if (err) {
            fprintf(stderr, "error: %s\n", err);
            status = 1;
        }
    } else {
        fprintf(stderr, "error: unknown command: %s\n", argv[2]);
        status = 1;
    }
    db_close(&db);
    return status;
}
