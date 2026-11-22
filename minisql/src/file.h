/* The database file: pages of one size, and the 100-byte header at the start of page 1.
   File format (sqlite.org/fileformat2.html), "The Database Header". */
#ifndef MINISQL_FILE_H
#define MINISQL_FILE_H
#include <stddef.h>
#include <stdint.h>

#define HEADER_SIZE 100

/* The header's fields, by their offset in the file. */
struct db_header {
    uint32_t page_size;          /* 16, 2 bytes: 1 means 65536 */
    uint8_t  write_format;       /* 18: 1 rollback journal, 2 WAL */
    uint8_t  read_format;        /* 19 */
    uint8_t  reserved;           /* 20: unused bytes at the end of each page */
    uint32_t change_counter;     /* 24 */
    uint32_t page_count;         /* 28: trusted only if 92 equals 24 */
    uint32_t freelist_trunk;     /* 32 */
    uint32_t freelist_count;     /* 36 */
    uint32_t schema_cookie;      /* 40 */
    uint32_t schema_format;      /* 44 */
    uint32_t cache_size;         /* 48 */
    uint32_t autovacuum_root;    /* 52 */
    uint32_t text_encoding;      /* 56: 1 UTF-8, 2 UTF-16le, 3 UTF-16be */
    uint32_t user_version;       /* 60 */
    uint32_t incremental_vacuum; /* 64 */
    uint32_t application_id;     /* 68 */
    uint32_t version_valid_for;  /* 92 */
    uint32_t sqlite_version;     /* 96 */
};

struct db {
    int fd;
    uint64_t file_size;
    struct db_header header;
    uint32_t usable_size;        /* U = page size - reserved */
    uint32_t page_count;         /* N */
};

/* Opens a database and checks its header. Returns NULL, or the message sqlite3 gives. */
const char *db_open(struct db *db, const char *path);
void db_close(struct db *db);

/* Reads len bytes at offset. Every read of the file goes through here. */
int file_read(struct db *db, uint64_t offset, void *buf, size_t len);

/* Reads page pgno (1 to M), all P bytes of it, into buf. */
int page_read(struct db *db, uint32_t pgno, uint8_t *buf);

#endif
