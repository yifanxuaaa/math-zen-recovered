#include "exec.h"
#include "btree.h"
#include "record.h"
#include "schema.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* The one statement minisql reads before Lesson 6: SELECT * FROM name, keywords in any case,
   the name bare or quoted, then nothing but ; and white space. Returns the name without its
   quotes, or NULL for any other statement. */
static char *select_star(const char *z) {
    struct token t[5];
    for (int i = 0; i < 4; i++) z = sql_token(z, &t[i]);
    do z = sql_token(z, &t[4]); while (t[4].kind == TK_PUNCT && *t[4].z == ';');
    if (!token_is(&t[0], "SELECT") || t[1].kind != TK_PUNCT || *t[1].z != '*' || !token_is(&t[2], "FROM") ||
        (t[3].kind != TK_WORD && t[3].kind != TK_QUOTED && t[3].kind != TK_STRING) || t[4].kind != TK_END)
        return NULL;
    return token_name(&t[3]);
}

/* Text and blobs as sqlite3's list mode writes them: their bytes as they are, up to the first
   zero byte (the shell prints C strings), but each control character other than a tab, a
   newline, or a carriage return before a newline, which becomes ^ and a letter: 0x1b is ^[
   (escapeOutput in shell.c). */
static void put_text(const uint8_t *p, uint64_t n) {
    const uint8_t *zero = memchr(p, 0, n);
    if (zero) n = (uint64_t)(zero - p);
    uint64_t from = 0;
    for (uint64_t i = 0; i < n; i++) {
        uint8_t c = p[i];
        if (c >= 0x20 || c == '\t' || c == '\n' || (c == '\r' && i + 1 < n && p[i + 1] == '\n')) continue;
        fwrite(p + from, 1, i - from, stdout);
        putchar_unlocked('^');
        putchar_unlocked(c + 0x40);
        from = i + 1;
    }
    fwrite(p + from, 1, n - from, stdout);
}

/* One value: NULL as nothing, a whole number in decimal, a real as "%!.15g" does, and a whole
   number as a real in a column of REAL affinity, which SQLite may store as a whole number to
   save room (OP_RealAffinity converts it back). */
static void put_value(const struct value *v, char affinity) {
    char s[32];
    if (v->type == 7 || (affinity == 'E' && v->type >= 1 && v->type <= 9))
        fwrite(s, 1, real_text(v->type == 7 ? value_real(v) : (double)value_int(v), 15, s), stdout);
    else if (v->type >= 1 && v->type <= 9)
        printf("%lld", (long long)value_int(v));
    else if (v->type >= 12)
        put_text(v->data, v->size);
}

static const char *unread(const struct column *col) {
    static char why[200];
    snprintf(why, sizeof why, "minisql cannot read the DEFAULT of column %s, which a row needs", col->name);
    return why;
}

/* Every row of the table, in rowid order, one line each, values joined by |. */
static const char *scan(struct db *db, uint32_t root, const struct table *t) {
    struct cursor c;
    struct row r;
    unsigned n;
    struct value *v = malloc(t->k * sizeof *v);
    const char *err = v ? cursor_first(&c, db, root) : "out of memory";
    for (; err == NULL && !cursor_eof(&c); err = cursor_next(&c)) {
        if ((err = cursor_row(&c, &r)) != NULL) break;
        if ((err = record_values(r.payload, r.len, v, t->k, &n)) != NULL) break;
        for (unsigned j = n; j < t->k; j++) {          /* a row older than the column */
            v[j] = t->col[j].dflt;
            if (!t->col[j].has_default && (int)j != t->ipk) err = unread(&t->col[j]);
        }
        if (err) break;
        for (unsigned j = 0; j < t->k; j++) {
            if (j > 0) putchar_unlocked('|');
            if ((int)j == t->ipk) printf("%lld", (long long)r.rowid); /* the rowid itself */
            else put_value(&v[j], t->col[j].affinity);
        }
        putchar_unlocked('\n');
    }
    if (v) cursor_close(&c);
    free(v);
    return err;
}

const char *exec(struct db *db, const char *sql) {
    char *name = select_star(sql);
    if (name == NULL) return "minisql reads only SELECT * FROM table until Lesson 6";
    if ((db->header.text_encoding & 3) >= 2) {
        free(name);
        return "this database stores text as UTF-16; minisql reads UTF-8 databases only";
    }
    struct schema s;
    struct table t = {0};
    const struct entry *e = NULL;
    const char *err = schema_read(db, &s);
    if (err == NULL && (same_name(name, "sqlite_schema") || same_name(name, "sqlite_master"))) {
        err = table_columns("CREATE TABLE x(type text,name text,tbl_name text,rootpage int,sql text)", &t);
        if (err == NULL) err = scan(db, 1, &t);         /* the schema's own table, page 1 */
    } else if (err == NULL && (err = schema_table(&s, name, &e)) == NULL) {
        err = table_columns(e->sql, &t);
        if (err == NULL) err = without_rowid(e, scan(db, e->rootpage, &t));
    }
    table_free(&t);
    schema_free(&s);
    free(name);
    return err;
}
