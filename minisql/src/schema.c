#include "schema.h"
#include "btree.h"
#include "record.h"
#include "trace.h"
#include <stdlib.h>
#include <string.h>

/* Names compare without regard to the case of ASCII letters only, as in SQLite: folding all
   of Unicode takes tables that would nearly double the size of SQLite (its FAQ, question 18). */
static int lower(unsigned char c) { return c >= 'A' && c <= 'Z' ? c + 32 : c; }

int same_name(const char *a, const char *b) {
    while (*a != '\0' && lower(*a) == lower(*b)) a++, b++;
    return lower(*a) == lower(*b);
}

/* SQLite's strHash: each byte without bit 0x20, the only bit in which 'a' and 'A' differ,
   so both cases hash alike; then a multiplication by 2654435761, about 2^32 divided by the
   golden ratio (Knuth's multiplicative hashing). */
static uint32_t hash(const char *z) {
    uint32_t h = 0;
    for (; *z != '\0'; z++) h = (h + ((unsigned char)*z & 0xdf)) * 2654435761u;
    return h;
}

/* The first slot to try: the hash modulo the number of slots, a power of two. */
static unsigned home(const struct schema *s, uint32_t h) { return h & (s->nslots - 1); }

const struct entry *schema_find(const struct schema *s, const char *name) {
    unsigned i = 0, start = 0, compared = 0;
    const struct entry *found = NULL;
    if (s->nslots > 0) start = i = home(s, hash(name));
    while (s->nslots > 0 && s->slots[i] != 0) {         /* 0: an empty slot, so no such name */
        const struct entry *e = &s->rows[s->slots[i] - 1];
        compared++;
        if (same_name(e->name, name)) { found = e; break; }
        i = (i + 1) & (s->nslots - 1);                  /* taken by another name: the next slot */
    }
    trace_find(start, compared, found ? (long)(found - s->rows) : -1);
    return found;
}

/* Puts row r in the hash table, which is kept at most half full: when it would be more,
   it doubles, and every name moves to its slot in the bigger table. */
static const char *put(struct schema *s, unsigned r) {
    if (2 * (s->names + 1) > s->nslots) {
        unsigned *old = s->slots, n = s->nslots;
        unsigned *slots = calloc(n ? 2 * n : 16, sizeof *slots);
        if (slots == NULL) return "out of memory";
        s->slots = slots;
        s->nslots = n ? 2 * n : 16;
        s->names = 0;
        for (unsigned j = 0; j < n; j++)
            if (old[j] != 0) put(s, old[j] - 1);
        free(old);
    }
    unsigned i = home(s, hash(s->rows[r].name));
    for (; s->slots[i] != 0; i = (i + 1) & (s->nslots - 1))
        if (same_name(s->rows[s->slots[i] - 1].name, s->rows[r].name))
            return MALFORMED;          /* two tables of the same name */
    s->slots[i] = r + 1;
    s->names++;
    return NULL;
}

static void free_entry(struct entry *e) {
    free(e->type);
    free(e->name);
    free(e->tbl_name);
    free(e->sql);
}

/* Appends a row, which now owns its strings. */
static const char *append(struct schema *s, struct entry e) {
    if (e.type == NULL || e.name == NULL || e.tbl_name == NULL) {
        free_entry(&e);
        return "out of memory";
    }
    if (s->count == s->room) {
        unsigned room = s->room ? 2 * s->room : 16;
        struct entry *more = realloc(s->rows, room * sizeof *more);
        if (more == NULL) {
            free_entry(&e);
            return "out of memory";
        }
        s->rows = more;
        s->room = room;
    }
    s->rows[s->count++] = e;
    if (strcmp(e.type, "table") != 0 && strcmp(e.type, "view") != 0) return NULL;
    return put(s, s->count - 1);                        /* tables and views: by name */
}

const char *schema_add(struct schema *s, const char *type, const char *name, const char *tbl_name,
                       uint32_t rootpage, const char *sql) {
    struct entry e = {strdup(type), strdup(name), strdup(tbl_name), rootpage, sql ? strdup(sql) : NULL};
    return append(s, e);
}

static int is_text(const struct value *v) { return v->type >= 13 && v->type % 2 == 1; }
static int is_int(const struct value *v) { return (v->type >= 1 && v->type <= 6) || v->type == 8 || v->type == 9; }

/* A text value as a C string. */
static char *copy(const struct value *v) {
    char *z = malloc(v->size + 1);
    if (z != NULL) {
        memcpy(z, v->data, v->size);
        z[v->size] = '\0';
    }
    return z;
}

/* Each cell of a leaf of sqlite_schema is one row: type, name, tbl_name, rootpage, sql. */
static const char *read_rows(struct cursor *c, struct frame *f, void *arg) {
    if (f->type != LEAF_TABLE) return NULL;
    for (unsigned i = 0; i < f->cells; i++) {
        struct row r;
        struct record rec;
        struct value v[5];
        int n = 0;
        const char *err = btree_row(c, f, i, &r);
        if (err == NULL) err = record_start(&rec, r.payload, r.len);
        while (err == NULL && n < 5 && record_next(&rec, &v[n], &err)) n++;
        if (err) return err;
        if (n < 5 || !is_text(&v[0]) || !is_text(&v[1]) || !is_text(&v[2]) || !is_int(&v[3]) ||
            !(is_text(&v[4]) || v[4].type == 0) || value_int(&v[3]) < 0 || value_int(&v[3]) > UINT32_MAX)
            return MALFORMED;
        struct entry e = {copy(&v[0]), copy(&v[1]), copy(&v[2]), (uint32_t)value_int(&v[3]),
                          v[4].type == 0 ? NULL : copy(&v[4])};
        if ((err = append(arg, e)) != NULL) return err;
        trace_entry(r.rowid, e.rootpage);
    }
    return NULL;
}

const char *schema_read(struct db *db, struct schema *s) {
    memset(s, 0, sizeof *s);
    return btree_walk(db, 1, read_rows, s);             /* the schema's root is page 1 */
}

void schema_free(struct schema *s) {
    for (unsigned i = 0; i < s->count; i++) free_entry(&s->rows[i]);
    free(s->rows);
    free(s->slots);
}
