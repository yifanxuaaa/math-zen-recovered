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
    if (v->type == 7 && isnan(get_real(v->data))) v->type = 0; /* SQLite reads a NaN as NULL */
    return 1;
}

const char *record_values(const uint8_t *rec, uint64_t len, struct value *v, unsigned max, unsigned *n) {
    struct record r;
    const char *err = record_start(&r, rec, len);
    *n = 0;
    while (err == NULL && *n < max && record_next(&r, &v[*n], &err)) ++*n;
    return err;
}

int64_t value_int(const struct value *v) {
    return v->type == 8 || v->type == 9 ? (int64_t)v->type - 8 : get_int(v->data, v->size);
}

double value_real(const struct value *v) { return get_real(v->data); }

/* (x[0] + x[1]) *= (y + yy) in double-double arithmetic, a pair of doubles that holds about
   32 digits (Dekker, 1971): SQLite's dekkerMul2, copied. */
static void mul2(volatile double *x, double y, double yy) {
    volatile double tx, ty, p, q, c, cc;
    double hx, hy;
    uint64_t m;
    memcpy(&m, (void *)&x[0], 8);
    m &= 0xfffffffffc000000ULL;                     /* the top 26 bits of the significand */
    memcpy(&hx, &m, 8);
    tx = x[0] - hx;
    memcpy(&m, &y, 8);
    m &= 0xfffffffffc000000ULL;
    memcpy(&hy, &m, 8);
    ty = y - hy;
    p = hx * hy;
    q = hx * ty + tx * hy;
    c = p + q;
    cc = p - c + q + tx * ty;
    cc = x[0] * yy + x[1] * y + cc;
    x[0] = c + cc;
    x[1] = c - x[0];
    x[1] += cc;
}

/* The decimal digits of r > 0 as SQLite finds them: r is scaled by powers of ten, in
   double-double, until it lies between about 9.2e17 and 9.2e18, and truncated to a whole
   number of 18 or 19 digits. Puts them in z and returns where the decimal point goes. */
static int real_digits(double r, char *z, int *n) {
    volatile double rr[2];
    int exp = 0;
    rr[0] = r;
    rr[1] = 0;
    if (rr[0] > 9.223372036854774784e+18) {
        while (rr[0] > 9.223372036854774784e+118) exp += 100, mul2(rr, 1.0e-100, -1.99918998026028836196e-117);
        while (rr[0] > 9.223372036854774784e+28) exp += 10, mul2(rr, 1.0e-10, -3.6432197315497741579e-27);
        while (rr[0] > 9.223372036854774784e+18) exp += 1, mul2(rr, 1.0e-01, -5.5511151231257827021e-18);
    } else {
        while (rr[0] < 9.223372036854774784e-83) exp -= 100, mul2(rr, 1.0e+100, -1.5902891109759918046e+83);
        while (rr[0] < 9.223372036854774784e+07) exp -= 10, mul2(rr, 1.0e+10, 0.0);
        while (rr[0] < 9.22337203685477478e+17) exp -= 1, mul2(rr, 1.0e+01, 0.0);
    }
    uint64_t v = rr[1] < 0 ? (uint64_t)rr[0] - (uint64_t)-rr[1] : (uint64_t)rr[0] + (uint64_t)rr[1];
    *n = snprintf(z, 24, "%llu", (unsigned long long)v);
    return *n + exp;
}

int real_text(double d, int digits, char *out) {
    char z[24], *o = out;
    int n = 1, dp = 1;                              /* digits, and where the point goes */
    if (d < 0) *o++ = '-', d = -d;                  /* -0.0 is not below 0: it prints 0.0 */
    if (isinf(d)) return (int)(o - out) + sprintf(o, "Inf");
    if (d == 0) strcpy(z, "0");
    else dp = real_digits(d, z, &n);
    if (n > digits) {                               /* round half up: 0.5 goes up */
        n = digits;
        int j = n - 1;
        if (z[n] >= '5') {
            while (j >= 0 && z[j] == '9') z[j--] = '0';
            if (j >= 0) z[j]++;
            else memmove(z + 1, z, n), z[0] = '1', dp++;  /* 999... became 1000... */
        }
    }
    while (n > 1 && z[n - 1] == '0') n--;           /* no trailing zeros */
    if (dp - 1 < -4 || dp - 1 >= digits)            /* 1.0e+100: one digit, the point, the rest */
        return (int)(o - out) + sprintf(o, "%c.%.*se%c%02d", z[0], n > 1 ? n - 1 : 1, n > 1 ? z + 1 : "0",
                                        dp - 1 < 0 ? '-' : '+', dp - 1 < 0 ? 1 - dp : dp - 1);
    int i = 0;                                      /* else 123.45, 100.0 or 0.00012 */
    if (dp <= 0) *o++ = '0';
    for (; i < dp; i++) *o++ = i < n ? z[i] : '0';
    *o++ = '.';
    for (int k = dp; k < 0; k++) *o++ = '0';
    if (i >= n) *o++ = '0';
    while (i < n) *o++ = z[i++];
    *o = '\0';
    return (int)(o - out);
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
