/* Varints and records: how SQLite stores a whole number in 1 to 9 bytes, and a row as a
   list of values. File format (sqlite.org/fileformat2.html), "Variable-length integers"
   in "B-tree Pages", and "Record Format". */
#ifndef MINISQL_RECORD_H
#define MINISQL_RECORD_H
#include <stdint.h>

#define MALFORMED "database disk image is malformed"

/* Reads the varint that starts at p and must end before end. Stores its value in *v and
   returns its length in bytes, 1 to 9, or 0 if it would run past end. */
int get_varint(const uint8_t *p, const uint8_t *end, uint64_t *v);

/* One value of a record: its serial type, and its bytes inside the record. */
struct value {
    uint64_t type;
    const uint8_t *data;
    uint64_t size;
};

/* A record read one value at a time: the next serial type in the header, and the next value
   after the header. */
struct record {
    const uint8_t *type, *header_end, *data, *end;
};

/* Starts reading the record of len bytes at rec. Returns NULL, or what is wrong with it. */
const char *record_start(struct record *r, const uint8_t *rec, uint64_t len);

/* Reads the next value into *v and returns 1; returns 0 after the last value, or on an
   error, which is then put in *err. */
int record_next(struct record *r, struct value *v, const char **err);

/* The number in a value whose serial type is an integer: 1 to 6, 8 or 9. */
int64_t value_int(const struct value *v);

/* The number in a value of serial type 7, a real. */
double value_real(const struct value *v);

/* Reads the header of a record once: the serial type and the place of each of its first max
   values go in v[0], v[1] ..., so that any column is then one array lookup (SQLite keeps the
   same in VdbeCursor.aType and aOffset). *n is how many values the record has, up to max.
   Returns NULL, or what is wrong with it. */
const char *record_values(const uint8_t *rec, uint64_t len, struct value *v, unsigned max, unsigned *n);

/* Writes d as SQLite's printf("%!.<digits>g") does (sqlite3FpDecode in util.c): at most
   digits significant digits, rounded half up, always with a point: 100.0, 0.1, 1.0e+100.
   out needs room for 32 bytes. Returns the length. */
int real_text(double d, int digits, char *out);

/* Prints the record of len bytes at rec as ",value,value..." in SQL quote style, the way
   sqlite3 -cmd '.mode quote' prints values. Returns NULL, or what is wrong with it. */
const char *record_print(const uint8_t *rec, uint64_t len);

#endif
