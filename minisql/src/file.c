#include "file.h"
#include "bytes.h"
#include "trace.h"
#include <fcntl.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

static const char MAGIC[16] = "SQLite format 3"; /* 15 letters and a zero byte */

int file_read(struct db *db, uint64_t offset, void *buf, size_t len) {
    trace_read(offset, len);
    return pread(db->fd, buf, len, (off_t)offset) == (ssize_t)len ? 0 : -1;
}

int page_read(struct db *db, uint32_t pgno, uint8_t *buf) {
    uint32_t P = db->header.page_size;
    return file_read(db, (uint64_t)(pgno - 1) * P, buf, P); /* page p starts at (p - 1) P */
}

static int power_of_two(uint32_t x) { return x != 0 && (x & (x - 1)) == 0; }

static void decode(struct db_header *x, const uint8_t *h) {
    uint32_t size = get2(h + 16);
    x->page_size = size == 1 ? 65536 : size;
    x->write_format = h[18];
    x->read_format = h[19];
    x->reserved = h[20];
    x->change_counter = get4(h + 24);
    x->page_count = get4(h + 28);
    x->freelist_trunk = get4(h + 32);
    x->freelist_count = get4(h + 36);
    x->schema_cookie = get4(h + 40);
    x->schema_format = get4(h + 44);
    x->cache_size = get4(h + 48);
    x->autovacuum_root = get4(h + 52);
    x->text_encoding = get4(h + 56);
    x->user_version = get4(h + 60);
    x->incremental_vacuum = get4(h + 64);
    x->application_id = get4(h + 68);
    x->version_valid_for = get4(h + 92);
    x->sqlite_version = get4(h + 96);
}

const char *db_open(struct db *db, const char *path) {
    memset(db, 0, sizeof *db);
    db->fd = open(path, O_RDONLY);
    struct stat st;
    if (db->fd < 0 || fstat(db->fd, &st) != 0) return "unable to open database file";
    db->file_size = (uint64_t)st.st_size;
    if (db->file_size == 0) return "unable to read database header"; /* an empty database */

    uint8_t h[HEADER_SIZE];
    size_t len = db->file_size < HEADER_SIZE ? (size_t)db->file_size : HEADER_SIZE;
    if (file_read(db, 0, h, len) != 0) return "unable to read database header";
    if (len < sizeof MAGIC || memcmp(h, MAGIC, sizeof MAGIC) != 0) return "file is not a database";
    if (len < HEADER_SIZE) return "database disk image is malformed";

    struct db_header *x = &db->header;
    decode(x, h);
    /* The checks SQLite makes before it trusts a header. */
    if (x->read_format > 2) return "file is not a database";
    if (memcmp(h + 21, "\100\040\040", 3) != 0) return "file is not a database"; /* 64, 32, 32 */
    if (!power_of_two(x->page_size) || x->page_size < 512) return "file is not a database";

    /* The page count at 28 is right only if the program that last wrote the file kept it
       up to date; it says so by copying the change counter to offset 92. A count larger
       than the file (where a last, partial page counts, as in sqlite3) is a damaged file. */
    if (x->page_count != 0 && x->change_counter == x->version_valid_for) {
        if (x->page_count > (db->file_size + x->page_size - 1) / x->page_size)
            return "database disk image is malformed";
        db->page_count = x->page_count;
    } else {
        db->page_count = (uint32_t)(db->file_size / x->page_size);
    }
    db->usable_size = x->page_size - x->reserved;
    if (db->usable_size < 480) return "file is not a database";
    trace_open(x->page_size, db->usable_size, db->page_count);
    return NULL;
}

void db_close(struct db *db) {
    if (db->fd >= 0) close(db->fd);
    db->fd = -1;
}
