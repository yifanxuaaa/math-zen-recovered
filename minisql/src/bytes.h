/* Numbers in a SQLite file are big-endian: the most significant byte comes first. */
#ifndef MINISQL_BYTES_H
#define MINISQL_BYTES_H
#include <stdint.h>

static inline uint16_t get2(const uint8_t *p) { return (uint16_t)(p[0] << 8 | p[1]); }
static inline uint32_t get4(const uint8_t *p) {
    return (uint32_t)p[0] << 24 | (uint32_t)p[1] << 16 | (uint32_t)p[2] << 8 | p[3];
}

#endif
