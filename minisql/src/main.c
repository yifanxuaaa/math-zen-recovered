/* minisql: a small SQLite, built one lesson at a time. */
#include "file.h"
#include <stdio.h>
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

int main(int argc, char **argv) {
    if (argc != 3) {
        fprintf(stderr, "usage: minisql FILE COMMAND\n");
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
    if (strcmp(argv[2], ".dbinfo") == 0) {
        dbinfo(&db);
    } else {
        fprintf(stderr, "error: unknown command: %s\n", argv[2]);
        status = 1;
    }
    db_close(&db);
    return status;
}
