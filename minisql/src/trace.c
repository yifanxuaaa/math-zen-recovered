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
