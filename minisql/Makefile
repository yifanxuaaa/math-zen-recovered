# minisql: see AGENTS.md. No dependencies beyond a C compiler and sqlite3.
CC     ?= cc
STD     = -std=c11 -D_POSIX_C_SOURCE=200809L -Wall -Wextra -Werror
SRC     = $(wildcard src/*.c)
HDR     = $(wildcard src/*.h)
WORK    = $${TMPDIR:-/tmp}/minisql
# Checks in the debug build. Address checks are off by default: the AddressSanitizer of
# Apple clang 16 fails to start on macOS 26. Use SAN=address,undefined where it works.
SAN    ?= undefined

minisql: $(SRC) $(HDR)
	$(CC) $(STD) -O2 -o $@ $(SRC)

minisql-debug: $(SRC) $(HDR)
	$(CC) $(STD) -O0 -g -fsanitize=$(SAN) -fno-sanitize-recover=all -o $@ $(SRC)

debug: minisql-debug

fixtures:
	sh tests/fixtures/make.sh

test: minisql-debug fixtures
	@for t in tests/lesson-*.sh; do [ -e "$$t" ] || continue; MINISQL=./minisql-debug sh "$$t" || exit 1; done
	@echo "all tests passed"

bench: minisql fixtures
	python3 bench/bench.py

clean:
	rm -rf minisql minisql-debug minisql-debug.dSYM "$(WORK)"

.PHONY: debug fixtures test bench clean
