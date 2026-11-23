#include "schema.h"
#include "btree.h"
#include "record.h"
#include "trace.h"
#include <ctype.h>
#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>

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
static unsigned home(const struct names *h, uint32_t x) { return x & (h->nslots - 1); }

/* The row called name in h, or NULL; *compared counts the names compared. */
static const struct entry *lookup(const struct schema *s, const struct names *h, const char *name,
                                  unsigned *start, unsigned *compared) {
    unsigned i = *start = h->nslots > 0 ? home(h, hash(name)) : 0;
    while (h->nslots > 0 && h->slots[i] != 0) {         /* 0: an empty slot, so no such name */
        const struct entry *e = &s->rows[h->slots[i] - 1];
        ++*compared;
        if (same_name(e->name, name)) return e;
        i = (i + 1) & (h->nslots - 1);                  /* taken by another name: the next slot */
    }
    return NULL;
}

const struct entry *schema_find(const struct schema *s, const char *name) {
    unsigned start, compared = 0;
    const struct entry *found = lookup(s, &s->tables, name, &start, &compared);
    trace_find(start, compared, found ? (long)(found - s->rows) : -1);
    return found;
}

/* Puts row r in h, which is kept at most half full: when it would be more, it doubles, and
   every name moves to its slot in the bigger table. Returns the row already there under the
   same name, r itself if there was none, or -1 if out of memory. */
static long put(struct schema *s, struct names *h, unsigned r) {
    if (2 * (h->count + 1) > h->nslots) {
        unsigned *old = h->slots, n = h->nslots;
        unsigned *slots = calloc(n ? 2 * n : 16, sizeof *slots);
        if (slots == NULL) return -1;
        h->slots = slots;
        h->nslots = n ? 2 * n : 16;
        h->count = 0;
        for (unsigned j = 0; j < n; j++)
            if (old[j] != 0) put(s, h, old[j] - 1);
        free(old);
    }
    unsigned i = home(h, hash(s->rows[r].name));
    for (; h->slots[i] != 0; i = (i + 1) & (h->nslots - 1))
        if (same_name(s->rows[h->slots[i] - 1].name, s->rows[r].name)) return h->slots[i] - 1;
    h->slots[i] = r + 1;
    h->count++;
    return r;
}

static void free_entry(struct entry *e) {
    free(e->type);
    free(e->name);
    free(e->tbl_name);
    free(e->sql);
}

/* The message sqlite3 gives for a schema it cannot use (corruptSchema in prepare.c). */
static const char *malformed(const char *name, const char *detail) {
    static char why[400];
    snprintf(why, sizeof why, "malformed database schema (%s)%s%s", name, *detail ? " - " : "", detail);
    return why;
}

/* Tables and views go in one hash table, indexes in the other. A name must not come twice in
   either, in any case of its ASCII letters, and a table must not take an index's name; an
   index may take a table's (sqlite3StartTable and sqlite3CreateIndex in build.c). */
static const char *add_name(struct schema *s, unsigned r) {
    char why[300] = "";
    const struct entry *e = &s->rows[r];
    int table = strcmp(e->type, "table") == 0 || strcmp(e->type, "view") == 0;
    unsigned start, compared = 0;
    if (!table && strcmp(e->type, "index") != 0) return NULL;   /* a trigger */
    long old = put(s, table ? &s->tables : &s->indexes, r);
    if (old < 0) return "out of memory";
    if (old != r && table)
        snprintf(why, sizeof why, "%s %s already exists", s->rows[old].type, e->name);
    else if (old != r)
        snprintf(why, sizeof why, "index %s already exists", e->name);
    else if (table && lookup(s, &s->indexes, e->name, &start, &compared))
        snprintf(why, sizeof why, "there is already an index named %s", e->name);
    return *why ? malformed(e->name, why) : NULL;
}

/* Appends a row, which now owns its strings; has_sql says it should have a statement. */
static const char *append(struct schema *s, struct entry e, int has_sql) {
    if (e.type == NULL || e.name == NULL || e.tbl_name == NULL || (has_sql && e.sql == NULL)) {
        free_entry(&e);                                 /* a copy failed */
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
    return add_name(s, s->count - 1);
}

const char *schema_add(struct schema *s, const char *type, const char *name, const char *tbl_name,
                       uint32_t rootpage, const char *sql) {
    struct entry e = {strdup(type), strdup(name), strdup(tbl_name), rootpage, sql ? strdup(sql) : NULL};
    return append(s, e, sql != NULL);
}

const char *schema_table(const struct schema *s, const char *name, const struct entry **found) {
    static char why[300];
    const struct entry *e = *found = schema_find(s, name);
    if (e == NULL)
        snprintf(why, sizeof why, "no such table: %s", name);
    else if (e->rootpage == 0)                          /* no b-tree: a view, or a virtual table */
        snprintf(why, sizeof why, "%s is a %s: it has no b-tree in this file (its root page is 0)",
                 e->name, strcmp(e->type, "view") == 0 ? "view" : "virtual table");
    return e == NULL || e->rootpage == 0 ? why : NULL;
}

const char *without_rowid(const struct entry *e, const char *err) {
    static char why[300];
    if (err == NULL || strstr(err, INDEX_ROOT) == NULL) return err;
    snprintf(why, sizeof why, "%s is a WITHOUT ROWID table: its rows are in an index b-tree "
             "(page %u), and minisql reads table b-trees only", e->name, e->rootpage);
    return why;
}

/* sqlite3 reads the schema's columns as text, so a blob does as well as text. */
static int is_text(const struct value *v) { return v->type >= 12; }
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

/* Each cell of a leaf of sqlite_schema is one row: type, name, tbl_name, rootpage, sql. The
   checks are sqlite3InitCallback's, in its order; a missing value is NULL. */
static const char *read_rows(struct cursor *c, struct frame *f, void *arg) {
    if (f->type != LEAF_TABLE) return NULL;
    for (unsigned i = 0; i < f->cells; i++) {
        struct row r;
        struct value v[5] = {{0}};
        unsigned n;
        char name[200] = "?";
        const char *err = btree_row(c, f, i, &r);
        if (err == NULL) err = record_values(r.payload, r.len, v, 5, &n);
        if (err) return err;
        if (is_text(&v[1])) snprintf(name, sizeof name, "%.*s", (int)v[1].size, (const char *)v[1].data);
        if (is_int(&v[1])) snprintf(name, sizeof name, "%lld", (long long)value_int(&v[1]));
        int64_t root = is_int(&v[3]) ? value_int(&v[3]) : -1;
        int has_sql = v[4].type != 0;
        if (v[3].type == 0 || !is_text(&v[0]) || !is_text(&v[1]) || !is_text(&v[2]) ||
            (has_sql && (!is_text(&v[4]) || v[4].size < 2 || lower(v[4].data[0]) != 'c' || lower(v[4].data[1]) != 'r')))
            return malformed(name, "");                 /* not a row sqlite3 can use */
        if (root < 0 || root > c->db->page_count || (!has_sql && root < 2))
            return malformed(name, "invalid rootpage");
        struct entry e = {copy(&v[0]), copy(&v[1]), copy(&v[2]), (uint32_t)root, has_sql ? copy(&v[4]) : NULL};
        if ((err = append(arg, e, has_sql)) != NULL) return err;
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
    free(s->tables.slots);
    free(s->indexes.slots);
}

/* The tokens the readers below need: words, quoted names, strings, numbers, blobs, and any
   other character on its own. White space and comments are skipped. */
static int is_word(unsigned char c) { return c == '_' || c == '$' || c >= 0x80 || isalnum(c); }

const char *sql_token(const char *z, struct token *t) {
    for (;;) {
        while (isspace((unsigned char)*z)) z++;
        if (z[0] == '-' && z[1] == '-') z += strcspn(z, "\n");
        else if (z[0] == '/' && z[1] == '*') z = strstr(z + 2, "*/") ? strstr(z + 2, "*/") + 2 : z + strlen(z);
        else break;
    }
    t->z = z;
    unsigned char c = *z;
    if (c == '\0') {
        t->kind = TK_END;
    } else if ((c == 'x' || c == 'X') && z[1] == '\'') {     /* x'cafe' */
        z = strchr(z + 2, '\'');
        t->kind = z ? TK_BLOB : TK_BAD;
        z = z ? z + 1 : t->z + strlen(t->z);
    } else if (is_word(c) && !isdigit(c)) {
        while (is_word(*z)) z++;
        t->kind = TK_WORD;
    } else if (isdigit(c) || (c == '.' && isdigit((unsigned char)z[1]))) {
        while (isalnum((unsigned char)*z) || *z == '.' || ((*z == '+' || *z == '-') && (z[-1] == 'e' || z[-1] == 'E'))) z++;
        t->kind = TK_NUMBER;
    } else if (c == '"' || c == '`' || c == '[' || c == '\'') { /* a doubled quote stays inside */
        char close = c == '[' ? ']' : c;
        for (z++; *z != '\0' && (*z != close || (close != ']' && z[1] == close)); z++)
            if (*z == close) z++;
        t->kind = *z == '\0' ? TK_BAD : c == '\'' ? TK_STRING : TK_QUOTED;
        z += *z != '\0';
    } else {
        z++;
        t->kind = TK_PUNCT;
    }
    t->n = (unsigned)(z - t->z);
    return z;
}

char *token_name(const struct token *t) {
    int quoted = t->kind != TK_WORD;
    char *name = malloc(t->n + 1), *o = name;
    for (unsigned i = quoted; name && i < t->n - quoted; i++) {
        *o++ = t->z[i];
        if (quoted && t->z[0] != '[' && t->z[i] == t->z[0]) i++; /* "" is " */
    }
    if (name) *o = '\0';
    return name;
}

int token_is(const struct token *t, const char *word) {
    return t->kind == TK_WORD && t->n == strlen(word) && strncasecmp(t->z, word, t->n) == 0;
}
static int punct(const struct token *t, char c) { return t->kind == TK_PUNCT && t->z[0] == c; }
static int is_name(const struct token *t) { return t->kind == TK_WORD || t->kind == TK_QUOTED || t->kind == TK_STRING; }

/* After a ( : the token after its ), skipping what is between, nested ( ) too. */
static const char *skip_parens(const char *z, struct token *t) {
    for (int depth = 1; depth > 0 && t->kind != TK_END; ) {
        z = sql_token(z, t);
        depth += punct(t, '(') - punct(t, ')');
    }
    return sql_token(z, t);
}

/* Does a type name contain this, in any case? */
static int has(const struct token *t, const char *part) {
    for (unsigned i = 0; i + strlen(part) <= t->n; i++)
        if (strncasecmp(t->z + i, part, strlen(part)) == 0) return 1;
    return 0;
}

/* A column's affinity from the words of its type, by sqlite3AffinityType's rules, in order:
   INT anywhere makes it integer (so FLOATING POINT is integer), then CHAR, CLOB or TEXT make
   it text, BLOB blob, REAL, FLOA or DOUB real; no type at all is blob, any other numeric. */
static char affinity(char aff, const struct token *t) {
    if (aff == 'D' || has(t, "INT")) return 'D';
    if (aff == 'B' || has(t, "CHAR") || has(t, "CLOB") || has(t, "TEXT")) return 'B';
    if (aff == 'A' || has(t, "BLOB")) return 'A';
    return aff == 'E' || has(t, "REAL") || has(t, "FLOA") || has(t, "DOUB") ? 'E' : 'C';
}

/* A DEFAULT that minisql can read: NULL, TRUE, FALSE, a whole number, or, where the column's
   affinity keeps them as they are (sqlite3ValueFromExpr converts the others), a real, a
   string or a blob. Anything else is left unread, and has_default stays 0. */
static const char *read_default(const char *z, struct token *t, struct column *col) {
    struct value *v = &col->dflt;
    char text[64], *end;
    int sign = 0;
    z = sql_token(z, t);
    if (punct(t, '-') || punct(t, '+')) sign = t->z[0], z = sql_token(z, t);
    if (t->kind == TK_NUMBER && t->n < sizeof text - 1 && !memchr(t->z, 'x', t->n) && !memchr(t->z, 'X', t->n)) {
        snprintf(text, sizeof text, "%s%.*s", sign == '-' ? "-" : "", (int)t->n, t->z);
        errno = 0;
        uint64_t bits = (uint64_t)strtoll(text, &end, 10);
        v->type = *end == '\0' && errno == 0 ? 6 : 7;   /* a whole number, or a real */
        double r = strtod(text, &end);
        if (v->type == 7 && (*end != '\0' || (col->affinity != 'A' && col->affinity != 'E'))) return z;
        if (v->type == 7) memcpy(&bits, &r, 8);
        uint8_t *b = malloc(8);                         /* 8 bytes, as a record holds them */
        for (int k = 0; b && k < 8; k++) b[k] = (uint8_t)(bits >> (56 - 8 * k));
        v->data = b;
        v->size = 8;
    } else if (sign == 0 && (token_is(t, "NULL") || token_is(t, "TRUE") || token_is(t, "FALSE"))) {
        v->type = token_is(t, "NULL") ? 0 : token_is(t, "TRUE") ? 9 : 8; /* 9 and 8: the integers 1 and 0 */
    } else if (sign == 0 && t->kind == TK_BLOB && t->n % 2 == 1) {    /* x'cafe': 2 hex digits a byte */
        uint8_t *b = malloc(v->size = t->n / 2 - 1);
        for (unsigned k = 0; b && k < v->size; k++) b[k] = (uint8_t)strtol((char[3]){t->z[2 + 2 * k], t->z[3 + 2 * k], 0}, NULL, 16);
        v->data = b;
        v->type = 12 + 2 * v->size;
    } else if (sign == 0 && t->kind == TK_STRING && (col->affinity == 'A' || col->affinity == 'B')) {
        v->data = (uint8_t *)token_name(t);
        v->size = v->data ? strlen((const char *)v->data) : 0;
        v->type = 13 + 2 * v->size;
    } else {
        return z;
    }
    col->has_default = v->type == 0 || v->type == 8 || v->type == 9 || v->data != NULL; /* or out of memory */
    return sql_token(z, t);
}

/* Words that end a column's type and start one of its constraints. */
static int constraint(const struct token *t) {
    static const char *words[] = {"CONSTRAINT", "PRIMARY", "NOT", "NULL", "UNIQUE", "CHECK", "DEFAULT",
                                  "COLLATE", "REFERENCES", "GENERATED", "AS", NULL};
    for (int i = 0; words[i]; i++)
        if (token_is(t, words[i])) return 1;
    return 0;
}

const char *table_columns(const char *sql, struct table *tb) {
    static char why[200];
    struct token t, pk = {TK_END, "", 0};
    memset(tb, 0, sizeof *tb);
    tb->ipk = -1;
    /* CREATE [TEMP] TABLE [IF NOT EXISTS] [schema.]name ( */
    const char *z = sql_token(sql_token(sql, &t), &t);
    if (token_is(&t, "TEMP") || token_is(&t, "TEMPORARY")) z = sql_token(z, &t);
    if (token_is(&t, "TABLE")) z = sql_token(z, &t);
    if (token_is(&t, "IF")) z = sql_token(sql_token(sql_token(z, &t), &t), &t);
    z = sql_token(z, &t);
    if (punct(&t, '.')) z = sql_token(sql_token(z, &t), &t);
    if (!punct(&t, '(')) return "minisql cannot read this CREATE statement until Lesson 6";
    z = sql_token(z, &t);
    while (t.kind != TK_END && !punct(&t, ')')) {
        if (token_is(&t, "CONSTRAINT") || token_is(&t, "PRIMARY") || token_is(&t, "UNIQUE") || token_is(&t, "CHECK") || token_is(&t, "FOREIGN")) {
            while (t.kind != TK_END && !punct(&t, ',') && !punct(&t, ')')) {  /* a table constraint */
                if (token_is(&t, "PRIMARY") && (z = sql_token(sql_token(z, &t), &t), punct(&t, '('))) {
                    z = sql_token(z, &pk);              /* PRIMARY KEY (one column): which one */
                    z = skip_parens(z, &t);
                    if (memchr(pk.z, ',', (size_t)(t.z - pk.z))) pk.kind = TK_END;
                } else {
                    z = punct(&t, '(') ? skip_parens(z, &t) : sql_token(z, &t);
                }
            }
        } else {
            if (!is_name(&t)) return "minisql cannot read this column list until Lesson 6";
            struct column *more = realloc(tb->col, (tb->k + 1) * sizeof *more);
            if (more == NULL) return "out of memory";
            struct column *col = &(tb->col = more)[tb->k++];
            memset(col, 0, sizeof *col);
            col->has_default = 1;                       /* no DEFAULT: NULL */
            if ((col->name = token_name(&t)) == NULL) return "out of memory";
            unsigned words = 0;
            for (z = sql_token(z, &t); is_name(&t) && !constraint(&t); z = sql_token(z, &t), words++) {
                char *word = token_name(&t);            /* the type: words, then maybe (n) */
                col->integer = words == 0 && word && strcasecmp(word, "INTEGER") == 0;
                free(word);
                col->affinity = affinity(col->affinity, &t);
            }
            if (words != 1) col->integer = 0;
            if (punct(&t, '(')) col->integer = 0, z = skip_parens(z, &t);
            if (col->affinity == 0) col->affinity = 'A';
            while (t.kind != TK_END && !punct(&t, ',') && !punct(&t, ')')) {
                if (token_is(&t, "PRIMARY")) {                /* PRIMARY KEY, not DESC */
                    z = sql_token(sql_token(z, &t), &t);
                    if (col->integer && !token_is(&t, "DESC")) tb->ipk = (int)tb->k - 1;
                } else if (token_is(&t, "DEFAULT")) {
                    col->has_default = 0;
                    z = read_default(z, &t, col);
                } else if (token_is(&t, "AS") || token_is(&t, "GENERATED")) {
                    snprintf(why, sizeof why, "minisql cannot compute the generated column %s", col->name);
                    return why;
                } else {
                    z = punct(&t, '(') ? skip_parens(z, &t) : sql_token(z, &t);
                }
            }
        }
        if (punct(&t, ',')) z = sql_token(z, &t);
    }
    char *name = is_name(&pk) ? token_name(&pk) : NULL; /* PRIMARY KEY(id), and id is INTEGER */
    for (unsigned i = 0; name && i < tb->k; i++)
        if (tb->col[i].integer && same_name(name, tb->col[i].name)) tb->ipk = (int)i;
    free(name);
    return NULL;
}

void table_free(struct table *t) {
    for (unsigned i = 0; i < t->k; i++) {
        free(t->col[i].name);
        free((void *)t->col[i].dflt.data);
    }
    free(t->col);
}
