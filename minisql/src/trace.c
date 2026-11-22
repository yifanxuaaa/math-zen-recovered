#include "trace.h"
#include <stdio.h>
#include <stdlib.h>

static int tracing(void) {
    static int on = -1;
    if (on < 0) on = getenv("MINISQL_TRACE") != NULL;
    return on;
}

void trace_read(uint64_t offset, size_t bytes) {
    if (tracing()) fprintf(stderr, "{\"op\":\"read\",\"offset\":%llu,\"bytes\":%zu}\n", (unsigned long long)offset, bytes);
}

void trace_open(uint32_t page_size, uint32_t usable_size, uint32_t page_count) {
    if (tracing()) fprintf(stderr, "{\"op\":\"open\",\"page_size\":%u,\"usable_size\":%u,\"page_count\":%u}\n", page_size, usable_size, page_count);
}

void trace_cell(uint32_t page, unsigned cell, unsigned offset, uint64_t payload, int64_t rowid) {
    if (tracing()) fprintf(stderr, "{\"op\":\"cell\",\"page\":%u,\"cell\":%u,\"offset\":%u,\"payload\":%llu,\"rowid\":%lld}\n", page, cell, offset, (unsigned long long)payload, (long long)rowid);
}

void trace_page(uint32_t page, int depth, unsigned type, unsigned cells) {
    if (tracing()) fprintf(stderr, "{\"op\":\"page\",\"page\":%u,\"depth\":%d,\"type\":%u,\"cells\":%u}\n", page, depth, type, cells);
}

void trace_entry(int64_t rowid, uint32_t rootpage) {
    if (tracing()) fprintf(stderr, "{\"op\":\"entry\",\"rowid\":%lld,\"rootpage\":%u}\n", (long long)rowid, rootpage);
}

void trace_find(unsigned slot, unsigned compared, long row) {
    if (tracing()) fprintf(stderr, "{\"op\":\"find\",\"slot\":%u,\"compared\":%u,\"row\":%ld}\n", slot, compared, row);
}
