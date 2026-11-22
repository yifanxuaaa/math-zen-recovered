#include "record.h"
#include "bytes.h"
#include <inttypes.h>
#include <math.h>
#include <stdio.h>
#include <string.h>

int get_varint(const uint8_t *p, const uint8_t *end, uint64_t *v) {
    uint64_t x = 0;
    for (int i = 0; i < 8; i++) {
        if (end - p <= i) return 0;
        x = x << 7 | (p[i] & 0x7f);                 /* each byte adds its low 7 bits */
        if (p[i] < 0x80) { *v = x; return i + 1; }  /* top bit 0: the last byte */
    }
    if (end - p <= 8) return 0;
    *v = x << 8 | p[8];                             /* a 9th byte adds all 8 bits */
    return 9;
}

/* The bytes a value of each serial type takes: 0 NULL, 1 to 6 integers, 7 a double, 8 and 9
   the integers 0 and 1, 10 and 11 reserved. From 12 on: a blob if even, text if odd. */
static const uint8_t SIZES[12] = {0, 1, 2, 3, 4, 6, 8, 8, 0, 0, 0, 0};

static uint64_t serial_size(uint64_t type) {
    return type < 12 ? SIZES[type] : (type - 12) / 2;
}

/* A big-endian two's-complement integer of n bytes (1 to 8), widened to 64 bits. */
static int64_t get_int(const uint8_t *p, uint64_t n) {
    uint64_t x = p[0] >= 0x80 ? UINT64_MAX : 0; /* negative: the missing bytes are all ones */
    for (uint64_t i = 0; i < n; i++) x = x << 8 | p[i];
    return (int64_t)x;
}

/* A big-endian IEEE 754 double: the same 64 bits as a C double, most significant first. */
static double get_real(const uint8_t *p) {
    uint64_t bits = (uint64_t)get4(p) << 32 | get4(p + 4);
    double d;
    memcpy(&d, &bits, sizeof d);
    return d;
}

/* sqlite3's quote mode prints a real with SQLite's own "%!.20g": at most 20 significant
   digits, and always a point. C's "%.20g" gives the same digits when the exact value has at
   most 18 of them (3.14 does not); the point is added here. */
static void print_real(double d) {
    if (isinf(d)) { fputs(d < 0 ? "-Inf" : "Inf", stdout); return; }
    if (d == 0) d = 0;                              /* -0.0 prints as 0.0 */
    char s[32];
    snprintf(s, sizeof s, "%.20g", d);
    int point = (int)strcspn(s, ".e");              /* where the point is, or belongs */
    if (s[point] == '.') fputs(s, stdout);
    else printf("%.*s.0%s", point, s, s + point);   /* 2 is 2.0, 1e+22 is 1.0e+22 */
}

/* Text and blobs are written a character at a time with putchar_unlocked: plain putchar locks
   standard output for every character, which took most of the time of .rows on a big table.
   minisql has one thread, so it needs no lock. */
static void print_value(uint64_t type, const uint8_t *p, uint64_t n) {
    if (type == 0) {
        fputs("NULL", stdout);
    } else if (type <= 6) {
        printf("%" PRId64, get_int(p, n));
    } else if (type == 7) {
        print_real(get_real(p));
    } else if (type <= 9) {
        printf("%d", (int)type - 8);               /* the value is in the type: no bytes */
    } else if (type % 2 == 0) {
        fputs("X'", stdout);                        /* a blob, in hex */
        for (uint64_t i = 0; i < n; i++) {
            putchar_unlocked("0123456789abcdef"[p[i] >> 4]);
            putchar_unlocked("0123456789abcdef"[p[i] & 15]);
        }
        putchar('\'');
    } else {
        putchar('\'');                              /* text, with each ' doubled */
        for (uint64_t i = 0; i < n; i++) {
            if (p[i] == '\'') putchar_unlocked('\'');
            putchar_unlocked(p[i]);
        }
        putchar('\'');
    }
}

const char *record_start(struct record *r, const uint8_t *rec, uint64_t len) {
    uint64_t header_size;
    int n = get_varint(rec, rec + len, &header_size); /* the size counts this varint too */
    if (n == 0 || header_size < (uint64_t)n || header_size > len) return MALFORMED;
    r->type = rec + n;                              /* the next serial type, in the header */
    r->header_end = r->data = rec + header_size;    /* the next value, after the header */
    r->end = rec + len;
    return NULL;
}

int record_next(struct record *r, struct value *v, const char **err) {
    if (r->type >= r->header_end) return 0;         /* no serial type left: the last value */
    int n = get_varint(r->type, r->header_end, &v->type);
    if (n == 0) { *err = MALFORMED; return 0; }
    if (v->type == 10 || v->type == 11) { *err = "serial types 10 and 11 are reserved"; return 0; }
    v->size = serial_size(v->type);
    if (v->size > (uint64_t)(r->end - r->data)) { *err = MALFORMED; return 0; }
    v->data = r->data;
    r->type += n;
    r->data += v->size;                             /* the next value starts right after */
    return 1;
}

int64_t value_int(const struct value *v) {
    return v->type == 8 || v->type == 9 ? (int64_t)v->type - 8 : get_int(v->data, v->size);
}

const char *record_print(const uint8_t *rec, uint64_t len) {
    struct record r;
    struct value v;
    const char *err = record_start(&r, rec, len);
    while (err == NULL && record_next(&r, &v, &err)) {
        putchar(',');
        print_value(v.type, v.data, v.size);
    }
    return err;
}
