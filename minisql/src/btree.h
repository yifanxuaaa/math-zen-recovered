/* Table b-trees: a table too big for one page is a tree of pages. Interior pages hold page
   numbers of the pages below them; leaf pages hold the rows. A row too big for its leaf keeps
   the rest on a chain of overflow pages. File format (sqlite.org/fileformat2.html), "B-tree
   Pages" and "Cell Payload Overflow Pages". */
#ifndef MINISQL_BTREE_H
#define MINISQL_BTREE_H
#include "file.h"

/* Byte 0 of a b-tree page, its type. */
#define INTERIOR_INDEX 0x02
#define INTERIOR_TABLE 0x05
#define LEAF_INDEX     0x0a
#define LEAF_TABLE     0x0d

/* Part of the message for a root page that is an index b-tree, not a table b-tree. */
#define INDEX_ROOT "is an index b-tree page"

#define MAX_DEPTH 20 /* SQLite's BTCURSOR_MAX_DEPTH: a deeper tree is malformed */

/* One page on the cursor's stack: the page itself, and where the cursor is in it. */
struct frame {
    uint32_t pgno;
    uint8_t *page;          /* all P bytes of it */
    const uint8_t *hdr;     /* its b-tree header: byte 100 on page 1, byte 0 on the others */
    uint8_t type;           /* header byte 0 */
    unsigned cells;         /* header bytes 3-4: the number of cells */
    unsigned next;          /* the walk: the child to visit next, 0 to cells (cells is the
                               right-most). The pull cursor: the cell it is on, on a leaf, or
                               the child it went down, on an interior page */
};

/* A cursor walks a table b-tree depth first, with no recursion: stack[0] holds the root,
   stack[depth - 1] the page being read, and each page in between the child it went down.
   The same stack serves the walk of Lesson 3, which calls a function on every page, and the
   cursor of Lesson 5, which the caller moves one row at a time. */
struct cursor {
    struct db *db;
    int depth;
    struct frame stack[MAX_DEPTH];
    uint32_t reads;         /* tree pages read: a walk that reads more than M pages is malformed */
    uint8_t *spill;         /* a page buffer for overflow pages */
    uint8_t *payload;       /* a payload put together from its overflow pages, */
    uint64_t room;          /* and the size of that buffer */
};

/* A row of a table leaf: its rowid and its payload, the record of Lesson 2. */
struct row {
    int64_t rowid;
    const uint8_t *payload; /* on the page, or in the cursor's payload buffer */
    uint64_t len;
};

/* Called on each page of the walk, with the cursor standing on it. A message stops the walk. */
typedef const char *visit_fn(struct cursor *c, struct frame *f, void *arg);

/* Visits every page of the table b-tree whose root is page root, reading each page once:
   a page before the pages below it, and children from left to right, so the leaves, and the
   rows in them, come in rowid order. Returns NULL, or what is wrong. */
const char *btree_walk(struct db *db, uint32_t root, visit_fn *visit, void *arg);

/* The pull cursor: SQLite's BtCursor with sqlite3BtreeFirst and sqlite3BtreeNext. The caller
   moves it from row to row, in rowid order, and reads the row it is on; a page is read only
   when the cursor first steps onto it, so each page of the tree is read once per scan.
   cursor_first puts it on the first row (or at the end, for an empty table), cursor_next on
   the next one; cursor_eof says it has passed the last row. Each returns NULL, or what is
   wrong. cursor_close frees its page buffers. */
const char *cursor_first(struct cursor *c, struct db *db, uint32_t root);
const char *cursor_next(struct cursor *c);
int cursor_eof(const struct cursor *c);
const char *cursor_row(struct cursor *c, struct row *r);
void cursor_close(struct cursor *c);

/* Child i of an interior page: the left child of cell i, or for i = cells the right-most
   child. 0, which is never a page, if cell i points outside the page. */
uint32_t btree_child(const struct cursor *c, const struct frame *f, unsigned i);

/* Reads cell i of a table leaf page into *r, following its overflow pages if it has any. */
const char *btree_row(struct cursor *c, const struct frame *f, unsigned i, struct row *r);

/* How many bytes of a table leaf payload of len bytes stay on the page, when U is usable. */
uint64_t local_size(uint64_t len, uint32_t usable);

#endif
