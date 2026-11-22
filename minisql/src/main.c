/* minisql: a small SQLite, built one lesson at a time. */
#include <stdio.h>

int main(int argc, char **argv) {
    (void)argv;
    if (argc != 3) {
        fprintf(stderr, "usage: minisql FILE COMMAND\n");
        return 1;
    }
    fprintf(stderr, "error: no commands yet\n");
    return 1;
}
