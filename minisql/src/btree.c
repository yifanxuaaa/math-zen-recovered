#include "btree.h"
#include "bytes.h"
#include "record.h"
#include "trace.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* The b-tree header is 8 bytes on a leaf and 12 on an interior page, whose bytes 8-11 hold
   the right-most child. The cell pointer array follows it, 2 bytes per cell. */
static unsigned header_size(uint8_t type) { return type == INTERIOR_TABLE ? 12 : 8; }

/* Cell i: its offset in the page is cell pointer i, and the cell must lie after the pointer
   array and inside U. Offsets are compared as numbers, so no pointer past the page is formed. */
static unsigned cell_at(const struct cursor *c, const struct frame *f, unsigned i) {
    unsigned pointers = (unsigned)(f->hdr - f->page) + header_size(f->type);
    unsigned at = get2(f->page + pointers + 2 * i);
    return at < pointers + 2 * f->cells || at >= c->db->usable_size ? 0 : at; /* 0: no cell */
}

uint32_t btree_child(const struct cursor *c, const struct frame *f, unsigned i) {
    if (i == f->cells) return get4(f->hdr + 8);         /* the right-most child */
    unsigned at = cell_at(c, f, i);                     /* an interior cell: 4 bytes of child, */
    if (at == 0 || at + 4 > c->db->usable_size) return 0;
    return get4(f->page + at);                          /* then the divider rowid, unused here */
}

/* Reads page pgno onto the top of the stack, after checking that it can be there. */
static const char *push(struct cursor *c, uint32_t pgno) {
    struct db *db = c->db;
    /* A page that points back up the tree would make the stack grow forever: the depth
       limit stops that cycle. A damaged tree can also reach the same pages through two
       parents, at a cost of up to f^20 reads: no walk reads more pages than the file has. */
    if (c->depth == MAX_DEPTH || pgno < 1 || pgno > db->page_count || c->reads == db->page_count)
        return MALFORMED;
    struct frame *f = &c->stack[c->depth];
    if (f->page == NULL && (f->page = malloc(db->header.page_size)) == NULL) return "out of memory";
    if (page_read(db, pgno, f->page) != 0) return "unable to read page";
    c->reads++;
    c->depth++;
    f->pgno = pgno;
    f->hdr = f->page + (pgno == 1 ? HEADER_SIZE : 0);   /* page 1 starts with the file header */
    f->type = f->hdr[0];
    f->cells = get2(f->hdr + 3);
    f->next = 0;
    trace_page(pgno, c->depth - 1, f->type, f->cells);
    if (f->type != LEAF_TABLE && f->type != INTERIOR_TABLE) return MALFORMED;
    if ((unsigned)(f->hdr - f->page) + header_size(f->type) + 2 * f->cells > db->usable_size)
        return MALFORMED;                               /* the pointer array must fit in U */
    /* No cells: an empty table is a root leaf. An interior page with no cells has one child,
       allowed on page 1 only: page 1 has 100 bytes less room than its child, so sqlite3 may
       leave the schema's rows in a child below an empty page 1, both as the schema grows
       (many.db at 43 tables) and when it shrinks back (shrunk.db). */
    if (f->cells == 0 && (c->depth > 1 || (f->type == INTERIOR_TABLE && pgno != 1))) return MALFORMED;
    return NULL;
}

/* Starts a cursor at the root: a message of its own for a root that is not a table b-tree. */
static const char *push_root(struct cursor *c, struct db *db, uint32_t root) {
    static char why[120];
    memset(c, 0, sizeof *c);
    c->db = db;
    const char *err = push(c, root);
    uint8_t type = c->stack[0].type;
    if (c->depth == 1 && type != LEAF_TABLE && type != INTERIOR_TABLE) { /* a root we cannot read */
        if (type == LEAF_INDEX || type == INTERIOR_INDEX)
            snprintf(why, sizeof why, "page %u " INDEX_ROOT " (type 0x%02x): minisql reads table b-trees only", root, type);
        else
            snprintf(why, sizeof why, "page %u is not a b-tree page: its type byte is 0x%02x", root, type);
        err = why;
    }
    return err;
}

void cursor_close(struct cursor *c) {
    for (int d = 0; d < MAX_DEPTH; d++) free(c->stack[d].page);
    free(c->spill);
    free(c->payload);
}

const char *btree_walk(struct db *db, uint32_t root, visit_fn *visit, void *arg) {
    struct cursor c;
    const char *err = push_root(&c, db, root);
    if (err == NULL) err = visit(&c, &c.stack[0], arg);
    while (err == NULL && c.depth > 0) {
        struct frame *f = &c.stack[c.depth - 1];        /* the page on top of the stack */
        if (f->type == LEAF_TABLE || f->next > f->cells) {
            c.depth--;                                  /* nothing left below it: back up */
            continue;
        }
        err = push(&c, btree_child(&c, f, f->next++));  /* down to its next child */
        if (err == NULL) err = visit(&c, &c.stack[c.depth - 1], arg);
    }
    cursor_close(&c);
    return err;
}

/* From the page on top of the stack down to the leftmost leaf below it, one page read per
   level: SQLite's moveToLeftmost. An interior frame's next is 0 here, its first child. */
static const char *leftmost(struct cursor *c) {
    const char *err = NULL;
    struct frame *f = &c->stack[c->depth - 1];
    while (err == NULL && f->type == INTERIOR_TABLE) {
        err = push(c, btree_child(c, f, f->next));
        f = &c->stack[c->depth - 1];
    }
    return err;
}

const char *cursor_first(struct cursor *c, struct db *db, uint32_t root) {
    const char *err = push_root(c, db, root);
    if (err == NULL) err = leftmost(c);
    if (err == NULL && c->stack[c->depth - 1].cells == 0) c->depth = 0;  /* an empty table */
    return err;
}

const char *cursor_next(struct cursor *c) {
    if (c->depth == 0) return NULL;
    struct frame *f = &c->stack[c->depth - 1];          /* a leaf */
    if (++f->next < f->cells) return NULL;              /* its next cell: no page read */
    do {                                                /* the leaf is done: climb */
        if (--c->depth == 0) return NULL;               /* past the root: the end */
        f = &c->stack[c->depth - 1];
    } while (++f->next > f->cells);                     /* until a page has a child left */
    const char *err = push(c, btree_child(c, f, f->next));
    return err ? err : leftmost(c);                     /* then down its leftmost path */
}

int cursor_eof(const struct cursor *c) { return c->depth == 0; }

const char *cursor_row(struct cursor *c, struct row *r) {
    struct frame *f = &c->stack[c->depth - 1];
    return btree_row(c, f, f->next, r);
}

uint64_t local_size(uint64_t len, uint32_t usable) {
    uint64_t X = usable - 35;                           /* the most a leaf cell keeps */
    if (len <= X) return len;
    uint64_t M = (usable - 12) * 32 / 255 - 23;         /* the least it keeps when it spills */
    uint64_t K = M + (len - M) % (usable - 4);          /* what fills the last overflow page */
    return K <= X ? K : M;
}

/* Puts a payload together: the local bytes from the cell, then U - 4 bytes from each
   overflow page in turn. The payload size says how many pages to read, so a chain that
   loops back on itself cannot make the loop run forever. */
static const char *read_overflow(struct cursor *c, const uint8_t *local, uint64_t n, uint32_t next, struct row *r) {
    struct db *db = c->db;
    uint32_t room = db->usable_size - 4;                /* payload bytes on an overflow page */
    if (r->len - n > (uint64_t)db->page_count * room) return MALFORMED;
    if (r->len > c->room) {
        free(c->payload);
        if ((c->payload = malloc(r->len)) == NULL) return "out of memory";
        c->room = r->len;
    }
    if (c->spill == NULL && (c->spill = malloc(db->header.page_size)) == NULL) return "out of memory";
    memcpy(c->payload, local, n);
    while (n < r->len) {
        if (next < 1 || next > db->page_count) return MALFORMED;
        if (page_read(db, next, c->spill) != 0) return "unable to read page";
        uint64_t take = r->len - n < room ? r->len - n : room;
        memcpy(c->payload + n, c->spill + 4, take);
        n += take;
        next = get4(c->spill);                          /* the next page, 0 after the last */
    }
    r->payload = c->payload;
    return NULL;
}

const char *btree_row(struct cursor *c, const struct frame *f, unsigned i, struct row *r) {
    unsigned at = cell_at(c, f, i);
    if (at == 0) return MALFORMED;
    const uint8_t *cell = f->page + at, *end = f->page + c->db->usable_size;
    uint64_t rowid;
    int n1 = get_varint(cell, end, &r->len);            /* a leaf cell: the payload size, */
    int n2 = n1 ? get_varint(cell + n1, end, &rowid) : 0; /* the rowid, */
    if (n2 == 0) return MALFORMED;
    const uint8_t *p = cell + n1 + n2;                  /* then the payload */
    r->rowid = (int64_t)rowid;
    uint64_t local = local_size(r->len, c->db->usable_size);
    uint64_t spill = local < r->len ? 4 : 0;            /* the first overflow page number */
    if (local + spill > (uint64_t)(end - p)) return MALFORMED;
    trace_cell(f->pgno, i, at, r->len, r->rowid);
    r->payload = p;
    if (spill == 0) return NULL;                        /* all of it is on the page */
    return read_overflow(c, p, local, get4(p + local), r);
}
