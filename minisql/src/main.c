/* minisql: a small SQLite, built one lesson at a time. */
#include "file.h"
#include "bytes.h"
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

/* Prints every row on one table leaf page, as "rowid,value,value...". It reads only what
   it needs of the page: its type, its number of cells and where each cell starts. */
static const char *leaf_rows(const uint8_t *page, uint32_t pgno, uint32_t usable) {
    static char why[160];
    uint32_t h = pgno == 1 ? HEADER_SIZE : 0;      /* page 1 starts with the file header */
    if (page[h] != 0x0d) {
        snprintf(why, sizeof why, "page %u is not a table leaf page: its type byte is 0x%02x, not 0x0d", pgno, page[h]);
        return why;
    }
    unsigned cells = get2(page + h + 3);
    if (h + 8 + 2 * cells > usable) return MALFORMED;
    for (unsigned i = 0; i < cells; i++) {
        unsigned at = get2(page + h + 8 + 2 * i);  /* cell i starts at this offset */
        if (at >= usable) return MALFORMED;
        const uint8_t *p = page + at, *end = page + usable;
        uint64_t payload, rowid;
        int n = get_varint(p, end, &payload);      /* a cell: the payload size, */
        if (n == 0) return MALFORMED;
        p += n;
        n = get_varint(p, end, &rowid);            /* the rowid, */
        if (n == 0) return MALFORMED;
        p += n;                                    /* then the record */
        if (payload > usable - 35) {               /* the most a table leaf cell holds */
            snprintf(why, sizeof why, "row %" PRId64 " is %" PRIu64 " bytes, more than the %u a page can hold: overflow pages are not supported yet",
                     (int64_t)rowid, payload, usable - 35);
            return why;
        }
        if (payload > (uint64_t)(end - p)) return MALFORMED;
        trace_cell(pgno, i, at, payload, (int64_t)rowid);
        printf("%" PRId64, (int64_t)rowid);
        const char *err = record_print(p, payload);
        putchar('\n');
        if (err) return err;
    }
    return NULL;
}

/* .rows PAGE: reads that one page and prints its rows. */
static const char *rows(struct db *db, const char *arg) {
    static char why[80];
    char *rest;
    unsigned long pgno = strtoul(arg, &rest, 10);
    if (*arg < '0' || *arg > '9' || *rest != '\0' || pgno < 1 || pgno > db->page_count) {
        snprintf(why, sizeof why, "no page %s: the file has pages 1 to %u", arg, db->page_count);
        return why;
    }
    if (db->header.text_encoding != 1)
        return "this database stores text as UTF-16; minisql reads UTF-8 databases only";
    uint8_t *page = malloc(db->header.page_size);
    if (page == NULL) return "out of memory";
    const char *err = "unable to read page";
    if (page_read(db, (uint32_t)pgno, page) == 0) err = leaf_rows(page, (uint32_t)pgno, db->usable_size);
    free(page);
    return err;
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
    } else if (strcmp(argv[2], ".rows") == 0 && argc == 4) {
        err = rows(&db, argv[3]);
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
