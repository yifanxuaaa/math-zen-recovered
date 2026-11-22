/* With MINISQL_TRACE set, minisql writes one JSON line to standard error for each event
   below. The tests count reads with it, and the lesson pictures replay it. */
#ifndef MINISQL_TRACE_H
#define MINISQL_TRACE_H
#include <stddef.h>
#include <stdint.h>

void trace_read(uint64_t offset, size_t bytes);
void trace_open(uint32_t page_size, uint32_t usable_size, uint32_t page_count);
void trace_cell(uint32_t page, unsigned cell, unsigned offset, uint64_t payload, int64_t rowid);
void trace_page(uint32_t page, int depth, unsigned type, unsigned cells);
void trace_entry(int64_t rowid, uint32_t rootpage);
void trace_find(unsigned slot, unsigned compared, long row);

#endif
