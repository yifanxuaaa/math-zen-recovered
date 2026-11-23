/* Running a statement. Until Lesson 6 parses SQL, minisql runs one: SELECT * FROM t, a full
   scan of table t that prints every row the way sqlite3 does by default (its list mode). */
#ifndef MINISQL_EXEC_H
#define MINISQL_EXEC_H
#include "file.h"

/* Runs sql on db, printing its rows. Returns NULL, or what is wrong. */
const char *exec(struct db *db, const char *sql);

#endif
