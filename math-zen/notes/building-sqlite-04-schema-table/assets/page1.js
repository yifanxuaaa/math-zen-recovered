// The movable version of page1.svg: page 1 of vet.db, byte by byte.
// Page 1 (made by the tagged make.sh) drawn as 8 rows of 512 bytes: the file header, the page
// header at byte 100, the cell pointers, the free space, the cells (one per schema row) and the
// reserved bytes. Step reads the headers, then follows one cell pointer and decodes that row,
// column by column; the offsets, payload sizes and rowids are those of minisql's trace (tag
// minisql-04), and the values those of sqlite3's sqlite_schema. Nothing moves until Play or Step;
// without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-04-schema-table.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 404\" width=\"400\" height=\"404\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Page 1 of vet.db: the file header, then a b-tree page that holds the schema</title>\n<desc>Page 1 of vet.db drawn as 8 rows of 512 bytes: the 100-byte file header, the 8-byte page header at byte 100, 7 cell pointers (14 bytes), 3,287 free bytes, then 7 cells from byte 3,409 to the end of the usable space, one per schema row, and 12 reserved bytes.</desc>\n<defs><pattern id=\"p1-hatch\" width=\"4\" height=\"4\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"4\" stroke=\"#9aa59b\" stroke-width=\"2\"/></pattern></defs>\n<text x=\"20.0\" y=\"20.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"15\" font-weight=\"600\">Page 1 of vet.db: 4,096 bytes, 512 per row</text>\n<rect x=\"20.0\" y=\"32.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"51.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"70.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"89.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"108.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"127.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"146.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"165.0\" width=\"360.0\" height=\"14.0\" fill=\"#ffffff\" stroke=\"#d3d9c6\" stroke-width=\"0.8\"/>\n<rect x=\"20.0\" y=\"32.0\" width=\"70.3\" height=\"14.0\" fill=\"#e6dca2\" stroke=\"none\"/>\n<rect x=\"90.3\" y=\"32.0\" width=\"5.6\" height=\"14.0\" fill=\"#2d6a4f\" stroke=\"none\"/>\n<rect x=\"95.9\" y=\"32.0\" width=\"9.8\" height=\"14.0\" fill=\"#8fa8d6\" stroke=\"none\"/>\n<rect x=\"257.0\" y=\"146.0\" width=\"90.0\" height=\"14.0\" fill=\"#d9bfd2\" stroke=\"none\"/>\n<rect x=\"347.0\" y=\"146.0\" width=\"33.0\" height=\"14.0\" fill=\"#efe2ec\" stroke=\"none\"/>\n<rect x=\"20.0\" y=\"165.0\" width=\"40.8\" height=\"14.0\" fill=\"#efe2ec\" stroke=\"none\"/>\n<rect x=\"60.8\" y=\"165.0\" width=\"47.8\" height=\"14.0\" fill=\"#d9bfd2\" stroke=\"none\"/>\n<rect x=\"108.6\" y=\"165.0\" width=\"57.7\" height=\"14.0\" fill=\"#efe2ec\" stroke=\"none\"/>\n<rect x=\"166.2\" y=\"165.0\" width=\"95.6\" height=\"14.0\" fill=\"#d9bfd2\" stroke=\"none\"/>\n<rect x=\"261.9\" y=\"165.0\" width=\"65.4\" height=\"14.0\" fill=\"#efe2ec\" stroke=\"none\"/>\n<rect x=\"327.3\" y=\"165.0\" width=\"44.3\" height=\"14.0\" fill=\"#d9bfd2\" stroke=\"none\"/>\n<rect x=\"371.6\" y=\"165.0\" width=\"8.4\" height=\"14.0\" fill=\"url(#p1-hatch)\" stroke=\"none\"/>\n<g id=\"p1-mark\" fill=\"none\" stroke=\"#26392f\" stroke-width=\"1.6\" opacity=\"0\"></g>\n<path id=\"p1-arrow\" d=\"\" fill=\"none\" stroke=\"#b2573f\" stroke-width=\"1.6\" opacity=\"0\"/>\n<rect x=\"20.0\" y=\"190.0\" width=\"11.0\" height=\"11.0\" fill=\"#e6dca2\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"35.0\" y=\"200.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">file header 100 B</text>\n<rect x=\"150.0\" y=\"190.0\" width=\"11.0\" height=\"11.0\" fill=\"#2d6a4f\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"165.0\" y=\"200.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">page header 8 B</text>\n<rect x=\"270.0\" y=\"190.0\" width=\"11.0\" height=\"11.0\" fill=\"#8fa8d6\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"285.0\" y=\"200.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">pointers 14 B</text>\n<rect x=\"20.0\" y=\"210.0\" width=\"11.0\" height=\"11.0\" fill=\"#d9bfd2\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"35.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">7 cells 675 B</text>\n<rect x=\"150.0\" y=\"210.0\" width=\"11.0\" height=\"11.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"165.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">free 3,287 B</text>\n<rect x=\"270.0\" y=\"210.0\" width=\"11.0\" height=\"11.0\" fill=\"url(#p1-hatch)\" stroke=\"#5d6b60\" stroke-width=\"0.6\"/>\n<text x=\"285.0\" y=\"220.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\">reserved 12 B</text>\n<text x=\"20.0\" y=\"246.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-what\" font-size=\"13\">Step reads page 1 from the top, then one row.</text>\n<rect x=\"20.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b0\" stroke=\"none\" rx=\"3\"/>\n<text x=\"34.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt0\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"50.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b1\" stroke=\"none\" rx=\"3\"/>\n<text x=\"64.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt1\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"80.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b2\" stroke=\"none\" rx=\"3\"/>\n<text x=\"94.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt2\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"110.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b3\" stroke=\"none\" rx=\"3\"/>\n<text x=\"124.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt3\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"140.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b4\" stroke=\"none\" rx=\"3\"/>\n<text x=\"154.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt4\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"170.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b5\" stroke=\"none\" rx=\"3\"/>\n<text x=\"184.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt5\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"200.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b6\" stroke=\"none\" rx=\"3\"/>\n<text x=\"214.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt6\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"230.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b7\" stroke=\"none\" rx=\"3\"/>\n<text x=\"244.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt7\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"260.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b8\" stroke=\"none\" rx=\"3\"/>\n<text x=\"274.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt8\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"290.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b9\" stroke=\"none\" rx=\"3\"/>\n<text x=\"304.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt9\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"320.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b10\" stroke=\"none\" rx=\"3\"/>\n<text x=\"334.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt10\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<rect x=\"350.0\" y=\"254.0\" width=\"28.0\" height=\"22.0\" fill=\"none\" id=\"p1-b11\" stroke=\"none\" rx=\"3\"/>\n<text x=\"364.0\" y=\"270.0\" text-anchor=\"middle\" fill=\"#26392f\" id=\"p1-bt11\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"296.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-line\" font-size=\"13\"></text>\n<text x=\"20.0\" y=\"322.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-c0\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">type</text>\n<text x=\"96.0\" y=\"322.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"p1-v0\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"341.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-c1\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">name</text>\n<text x=\"96.0\" y=\"341.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"p1-v1\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"360.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-c2\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">tbl_name</text>\n<text x=\"96.0\" y=\"360.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"p1-v2\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"379.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-c3\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">rootpage</text>\n<text x=\"96.0\" y=\"379.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"p1-v3\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n<text x=\"20.0\" y=\"398.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"p1-c4\" font-size=\"13\" font-weight=\"600\" opacity=\"0.35\">sql</text>\n<text x=\"96.0\" y=\"398.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"p1-v4\" font-size=\"13\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\"></text>\n</svg>\n";
const ROWS = [{"row": "pets", "rowid": 1, "type": "table", "root": 2, "parts": [{"lo": 108, "hi": 110, "what": "cell pointer 0", "line": "= 4,021: the cell starts at byte 4,021", "bytes": "0f b5"}, {"lo": 4021, "hi": 4023, "what": "payload size, rowid", "line": "payload 61 bytes, rowid 1", "bytes": "3d 01"}, {"lo": 4023, "hi": 4029, "what": "record header", "line": "header 6 bytes; serial types 23 21 21 1 95", "bytes": "06 17 15 15 01 5f"}, {"lo": 4029, "hi": 4034, "what": "type", "col": 0, "value": "'table'", "type": 23, "kind": "text", "size": 5, "bytes": "74 61 62 6c 65"}, {"lo": 4034, "hi": 4038, "what": "name", "col": 1, "value": "'pets'", "type": 21, "kind": "text", "size": 4, "bytes": "70 65 74 73"}, {"lo": 4038, "hi": 4042, "what": "tbl_name", "col": 2, "value": "'pets'", "type": 21, "kind": "text", "size": 4, "bytes": "70 65 74 73"}, {"lo": 4042, "hi": 4043, "what": "rootpage", "col": 3, "value": "2", "type": 1, "kind": "integer", "size": 1, "bytes": "02"}, {"lo": 4043, "hi": 4084, "what": "sql", "col": 4, "value": "'CREATE TABLE pets(name, kind, age, photo)'", "type": 95, "kind": "text", "size": 41, "bytes": "43 52 45 41 54 45 20 54 41 42 4c …"}], "at": 4021, "end": 4084, "says": ["Page 1 of vet.db, all 4,096 bytes. It starts with the file header; the rest is an ordinary b-tree page, laid out as in Lesson 3. Choose a row, then Play or Step.", "Bytes 0–99 are the file header of Lesson 1: the magic string “SQLite format 3”, the page size, the page count… Only page 1 has one, so its page header starts at byte 100, not 0.", "Bytes 100–107, the page header: type 0d, a leaf of a table b-tree; 7 cells; cell content from byte 3,409. A leaf, so all of vet.db’s schema is on this one page: 7 rows.", "Cell pointer 0, bytes 108–109: 0f b5 = 4,021. The row for pets starts at byte 4,021. Pointers are in rowid order, and the cells were written from the end backwards.", "Like any cell of a table leaf, it starts with the payload size, 61 bytes, and the rowid, 1, as varints.", "Then the record of Lesson 2. Its header is 6 bytes: its own size, then one serial type per column: 23 (text, 5 bytes), 21 (text, 4 bytes), 21 (text, 4 bytes), 1 (integer, 1 byte), 95 (text, 41 bytes).", "type: 'table'. One of table, index, view and trigger.", "name: 'pets', the name SQL uses for it.", "tbl_name: the table the row belongs to. For a table, itself.", "rootpage: 2, the page where the b-tree of pets starts. A one-byte integer (serial type 1).", "sql: the CREATE statement as it was written. It is the only place the file keeps the columns; sqlite3 parses it when it opens the file, minisql keeps the text (Lesson 6 parses it)."]}, {"row": "visits", "rowid": 3, "type": "table", "root": 14, "parts": [{"lo": 112, "hi": 114, "what": "cell pointer 2", "line": "= 3,792: the cell starts at byte 3,792", "bytes": "0e d0"}, {"lo": 3792, "hi": 3795, "what": "payload size, rowid", "line": "payload 133 bytes, rowid 3", "bytes": "81 05 03"}, {"lo": 3795, "hi": 3802, "what": "record header", "line": "header 7 bytes; serial types 23 25 25 1 229", "bytes": "07 17 19 19 01 81 65"}, {"lo": 3802, "hi": 3807, "what": "type", "col": 0, "value": "'table'", "type": 23, "kind": "text", "size": 5, "bytes": "74 61 62 6c 65"}, {"lo": 3807, "hi": 3813, "what": "name", "col": 1, "value": "'visits'", "type": 25, "kind": "text", "size": 6, "bytes": "76 69 73 69 74 73"}, {"lo": 3813, "hi": 3819, "what": "tbl_name", "col": 2, "value": "'visits'", "type": 25, "kind": "text", "size": 6, "bytes": "76 69 73 69 74 73"}, {"lo": 3819, "hi": 3820, "what": "rootpage", "col": 3, "value": "14", "type": 1, "kind": "integer", "size": 1, "bytes": "0e"}, {"lo": 3820, "hi": 3928, "what": "sql", "col": 4, "value": "'CREATE TABLE visits(id INTEGER PRIMARY KEY AUTOINCREMENT, pet INTEGER, owner INTEGER, day TEXT, reason TEXT)'", "type": 229, "kind": "text", "size": 108, "bytes": "43 52 45 41 54 45 20 54 41 42 4c …"}], "at": 3792, "end": 3928, "says": ["Page 1 of vet.db, all 4,096 bytes. It starts with the file header; the rest is an ordinary b-tree page, laid out as in Lesson 3. Choose a row, then Play or Step.", "Bytes 0–99 are the file header of Lesson 1: the magic string “SQLite format 3”, the page size, the page count… Only page 1 has one, so its page header starts at byte 100, not 0.", "Bytes 100–107, the page header: type 0d, a leaf of a table b-tree; 7 cells; cell content from byte 3,409. A leaf, so all of vet.db’s schema is on this one page: 7 rows.", "Cell pointer 2, bytes 112–113: 0e d0 = 3,792. The row for visits starts at byte 3,792. Pointers are in rowid order, and the cells were written from the end backwards.", "Like any cell of a table leaf, it starts with the payload size, 133 bytes, and the rowid, 3, as varints.", "Then the record of Lesson 2. Its header is 7 bytes: its own size, then one serial type per column: 23 (text, 5 bytes), 25 (text, 6 bytes), 25 (text, 6 bytes), 1 (integer, 1 byte), 229 (text, 108 bytes).", "type: 'table'. One of table, index, view and trigger.", "name: 'visits', the name SQL uses for it.", "tbl_name: the table the row belongs to. For a table, itself.", "rootpage: 14, the page where the b-tree of visits starts. A one-byte integer (serial type 1).", "sql: the CREATE statement as it was written. It is the only place the file keeps the columns; sqlite3 parses it when it opens the file, minisql keeps the text (Lesson 6 parses it)."]}, {"row": "visits_pet", "rowid": 5, "type": "index", "root": 16, "parts": [{"lo": 116, "hi": 118, "what": "cell pointer 4", "line": "= 3,642: the cell starts at byte 3,642", "bytes": "0e 3a"}, {"lo": 3642, "hi": 3644, "what": "payload size, rowid", "line": "payload 66 bytes, rowid 5", "bytes": "42 05"}, {"lo": 3644, "hi": 3650, "what": "record header", "line": "header 6 bytes; serial types 23 33 25 1 89", "bytes": "06 17 21 19 01 59"}, {"lo": 3650, "hi": 3655, "what": "type", "col": 0, "value": "'index'", "type": 23, "kind": "text", "size": 5, "bytes": "69 6e 64 65 78"}, {"lo": 3655, "hi": 3665, "what": "name", "col": 1, "value": "'visits_pet'", "type": 33, "kind": "text", "size": 10, "bytes": "76 69 73 69 74 73 5f 70 65 74"}, {"lo": 3665, "hi": 3671, "what": "tbl_name", "col": 2, "value": "'visits'", "type": 25, "kind": "text", "size": 6, "bytes": "76 69 73 69 74 73"}, {"lo": 3671, "hi": 3672, "what": "rootpage", "col": 3, "value": "16", "type": 1, "kind": "integer", "size": 1, "bytes": "10"}, {"lo": 3672, "hi": 3710, "what": "sql", "col": 4, "value": "'CREATE INDEX visits_pet ON visits(pet)'", "type": 89, "kind": "text", "size": 38, "bytes": "43 52 45 41 54 45 20 49 4e 44 45 …"}], "at": 3642, "end": 3710, "says": ["Page 1 of vet.db, all 4,096 bytes. It starts with the file header; the rest is an ordinary b-tree page, laid out as in Lesson 3. Choose a row, then Play or Step.", "Bytes 0–99 are the file header of Lesson 1: the magic string “SQLite format 3”, the page size, the page count… Only page 1 has one, so its page header starts at byte 100, not 0.", "Bytes 100–107, the page header: type 0d, a leaf of a table b-tree; 7 cells; cell content from byte 3,409. A leaf, so all of vet.db’s schema is on this one page: 7 rows.", "Cell pointer 4, bytes 116–117: 0e 3a = 3,642. The row for visits_pet starts at byte 3,642. Pointers are in rowid order, and the cells were written from the end backwards.", "Like any cell of a table leaf, it starts with the payload size, 66 bytes, and the rowid, 5, as varints.", "Then the record of Lesson 2. Its header is 6 bytes: its own size, then one serial type per column: 23 (text, 5 bytes), 33 (text, 10 bytes), 25 (text, 6 bytes), 1 (integer, 1 byte), 89 (text, 38 bytes).", "type: 'index'. One of table, index, view and trigger.", "name: 'visits_pet', the name SQL uses for it.", "tbl_name: 'visits', the table this index is on.", "rootpage: 16, the page where the b-tree of visits_pet starts. A one-byte integer (serial type 1).", "sql: the CREATE statement as it was written. It is the only place the file keeps the columns; sqlite3 parses it when it opens the file, minisql keeps the text (Lesson 6 parses it)."]}, {"row": "checkups", "rowid": 6, "type": "view", "root": 0, "parts": [{"lo": 118, "hi": 120, "what": "cell pointer 5", "line": "= 3,537: the cell starts at byte 3,537", "bytes": "0d d1"}, {"lo": 3537, "hi": 3539, "what": "payload size, rowid", "line": "payload 103 bytes, rowid 6", "bytes": "67 06"}, {"lo": 3539, "hi": 3546, "what": "record header", "line": "header 7 bytes; serial types 21 29 29 8 165", "bytes": "07 15 1d 1d 08 81 25"}, {"lo": 3546, "hi": 3550, "what": "type", "col": 0, "value": "'view'", "type": 21, "kind": "text", "size": 4, "bytes": "76 69 65 77"}, {"lo": 3550, "hi": 3558, "what": "name", "col": 1, "value": "'checkups'", "type": 29, "kind": "text", "size": 8, "bytes": "63 68 65 63 6b 75 70 73"}, {"lo": 3558, "hi": 3566, "what": "tbl_name", "col": 2, "value": "'checkups'", "type": 29, "kind": "text", "size": 8, "bytes": "63 68 65 63 6b 75 70 73"}, {"lo": 3566, "hi": 3566, "what": "rootpage", "col": 3, "value": "0", "type": 8, "kind": "integer", "size": 0, "bytes": ""}, {"lo": 3566, "hi": 3642, "what": "sql", "col": 4, "value": "'CREATE VIEW checkups AS SELECT pet, day FROM visits WHERE reason = 'checkup''", "type": 165, "kind": "text", "size": 76, "bytes": "43 52 45 41 54 45 20 56 49 45 57 …"}], "at": 3537, "end": 3642, "says": ["Page 1 of vet.db, all 4,096 bytes. It starts with the file header; the rest is an ordinary b-tree page, laid out as in Lesson 3. Choose a row, then Play or Step.", "Bytes 0–99 are the file header of Lesson 1: the magic string “SQLite format 3”, the page size, the page count… Only page 1 has one, so its page header starts at byte 100, not 0.", "Bytes 100–107, the page header: type 0d, a leaf of a table b-tree; 7 cells; cell content from byte 3,409. A leaf, so all of vet.db’s schema is on this one page: 7 rows.", "Cell pointer 5, bytes 118–119: 0d d1 = 3,537. The row for checkups starts at byte 3,537. Pointers are in rowid order, and the cells were written from the end backwards.", "Like any cell of a table leaf, it starts with the payload size, 103 bytes, and the rowid, 6, as varints.", "Then the record of Lesson 2. Its header is 7 bytes: its own size, then one serial type per column: 21 (text, 4 bytes), 29 (text, 8 bytes), 29 (text, 8 bytes), 8 (the integer 0, no bytes), 165 (text, 76 bytes).", "type: 'view'. One of table, index, view and trigger.", "name: 'checkups', the name SQL uses for it.", "tbl_name: for a view, itself.", "rootpage: 0, serial type 8, the integer 0 kept in the type itself, with no bytes: a view has no b-tree.", "sql: the CREATE statement as it was written. It is the only place the file keeps the columns; sqlite3 parses it when it opens the file, minisql keeps the text (Lesson 6 parses it)."]}];
const HDR = [13, 0, 0, 0, 7, 13, 81, 0];
const FILEHDR = [83, 81, 76, 105, 116, 101, 32, 102, 111, 114, 109, 97];
const P = 4096;
const GEOM = {"x": 20, "w": 360, "y": 32, "row": 14, "gap": 5, "per": 512};
const NS = 'http://www.w3.org/2000/svg';
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const svgEl = (tag, attrs = {}, text) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text != null) node.textContent = text;
  return node;
};
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (n) => n.toLocaleString('en-US');
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; // a frame can come before the step began
function addStyle(id, css) {
  if (document.getElementById(id)) return;
  const style = html('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}
// The same drawing as the plain picture, inline so it can move. The site's .live styles
// colour every text muted; the drawing's own colours are kept as inline styles.
function inline(markup) {
  const box = document.createElement('template');
  box.innerHTML = markup;
  const view = box.content.querySelector('svg');
  view.removeAttribute('width');
  view.removeAttribute('height');
  for (const t of view.querySelectorAll('text')) t.style.fill = t.getAttribute('fill');
  return view;
}
function controls(extra = []) {
  const bar = html('div', 'live-controls');
  const make = (text) => { const b = html('button', null, text); b.type = 'button'; bar.append(b); return b; };
  const out = { bar, play: make('Play'), step: make('Step'), reset: make('Reset') };
  for (const node of extra) bar.append(node);
  return out;
}
// A row of choice buttons (.live-choice): returns the box and the buttons.
function choices(label, names) {
  const box = html('div', 'live-choice');
  box.append(html('span', null, label));
  const buttons = names.map((name) => { const b = html('button', null, name); b.type = 'button'; box.append(b); return b; });
  const options = html('div', 'live-options');
  options.append(box);
  return { options, buttons };
}
// Shows step `at` of `count`. Moving into a step takes dur(at) ms, drawn by render(at, t)
// with t from 0 to 1; with reduced motion every step appears at once. Play runs the steps
// with a pause between them, Step shows the next one, Reset goes back to the start.
function stepper({ count, render, dur = () => 600, gap = () => 1300, ui }) {
  let at = 0;
  let t = 1;
  let playing = false;
  let raf = 0;
  let timer = 0;
  let began = 0;
  const last = () => (typeof count === 'function' ? count() : count) - 1;
  const draw = () => {
    render(at, t);
    ui.step.disabled = at >= last() && t >= 1;
  };
  function halt() {
    playing = false;
    clearTimeout(timer);
    ui.play.textContent = 'Play';
  }
  function settle() {
    cancelAnimationFrame(raf);
    t = 1;
  }
  function frame(now) {
    t = Math.min(1, (now - began) / dur(at));
    draw();
    if (t < 1) raf = requestAnimationFrame(frame);
    else if (playing) timer = setTimeout(next, gap(at));
  }
  function go(i) {
    settle();
    clearTimeout(timer);
    at = i;
    if (still.matches || dur(at) <= 0) {
      t = 1;
      draw();
      if (playing) timer = setTimeout(next, gap(at));
    } else {
      t = 0;
      began = performance.now();
      draw();
      raf = requestAnimationFrame(frame);
    }
  }
  function next() {
    if (at >= last()) { halt(); draw(); return; }
    go(at + 1);
  }
  ui.play.addEventListener('click', () => {
    if (playing) { halt(); return; }
    playing = true;
    ui.play.textContent = 'Pause';
    if (at >= last()) go(0);
    else if (t < 1) { /* the move in progress carries on, then the next step */ } else next();
  });
  ui.step.addEventListener('click', () => {
    halt();
    if (t < 1) { settle(); draw(); } else next();
  });
  ui.reset.addEventListener('click', () => {
    halt();
    settle();
    at = 0;
    draw();
  });
  draw();
  return { jump(i) { halt(); go(i); }, get at() { return at; }, redraw: draw };
}
// Elements drawn with data-at="k" appear at step k (fading in during that step) and stay;
// with data-only they show at step k alone, at the opacity in data-glow.
function reveal(group, at, t) {
  for (const node of group.querySelectorAll('[data-at]')) {
    const k = Number(node.dataset.at);
    const only = node.dataset.only === '1';
    const full = Number(node.dataset.glow ?? 1);
    const on = only ? at === k : at >= k;
    node.setAttribute('opacity', on ? (at === k && k > 0 ? ease(t) : 1) * full : 0);
  }
}
// The site's styles colour every SVG text muted; a text drawn here keeps its own colour inline.
const svgText = (attrs, text) => { const node = svgEl('text', attrs, text); node.style.fill = attrs.fill; return node; };

function rects(a, b) {
  const out = [];
  while (a < b) {
    const row = Math.floor(a / GEOM.per);
    const end = Math.min(b, (row + 1) * GEOM.per);
    out.push([GEOM.x + (a % GEOM.per) * GEOM.w / GEOM.per, GEOM.y + row * (GEOM.row + GEOM.gap), (end - a) * GEOM.w / GEOM.per, GEOM.row]);
    a = end;
  }
  return out;
}
const hex2 = (b) => b.toString(16).padStart(2, '0');
const COLS = ['type', 'name', 'tbl_name', 'rootpage', 'sql'];
function mount(img) {
  const figure = html('figure', 'live page1-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'Page 1 of vet.db byte by byte: the file header, the page header, and one schema row decoded column by column.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Row', ROWS.map((r) => r.row));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let ri = 0;
  const mark = q('p1-mark');
  const arrow = q('p1-arrow');
  const centre = (a, b) => { const [x, y, w, h] = rects(a, b)[0]; return [x + w / 2, y + h / 2]; };

  function render(at, t) {
    pick.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === ri)));
    const r = ROWS[ri];
    mark.replaceChildren();
    let lo = 0, hi = 0, bytes = [], what = 'Step reads page 1 from the top, then one row.', line = '';
    if (at === 1) { lo = 0; hi = 100; bytes = FILEHDR.map(hex2).concat(['…']); what = 'bytes 0–99: the file header'; line = '“SQLite format 3”, page size, page count, …'; }
    else if (at === 2) { lo = 100; hi = 108; bytes = HDR.map(hex2); what = 'bytes 100–107: the page header'; line = `type 0d: table leaf · ${HDR[4]} cells · content at ${num(HDR[5] * 256 + HDR[6])}`; }
    else if (at >= 3) {
      const p = r.parts[at - 3];
      lo = p.lo; hi = p.hi; bytes = p.bytes.split(' ');
      what = `bytes ${num(p.lo)}–${num(p.hi - 1)}: ${p.what}`;
      line = p.line ?? (p.size ? `serial type ${p.type}: ${p.kind}, ${p.size} byte${p.size === 1 ? '' : 's'}` : `serial type ${p.type}: no bytes`);
    }
    if (at >= 1 && hi > lo) for (const x of rects(lo, hi)) mark.append(svgEl('rect', { x: x[0] - 1, y: x[1] - 1.5, width: x[2] + 2, height: x[3] + 3 }));
    mark.setAttribute('opacity', at >= 1 && hi > lo ? 1 : 0);
    // At the cell pointer, an arrow from the pointer to its cell.
    if (at === 3) {
      const p = r.parts[0];
      const [x1, y1] = centre(p.lo, p.hi);
      const [x2, y2] = centre(r.at, Math.min(r.end, (Math.floor(r.at / GEOM.per) + 1) * GEOM.per));
      const len = Math.hypot(x2 - x1, y2 - y1) + 1;
      arrow.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`);
      arrow.setAttribute('stroke-dasharray', `${len}`);
      arrow.setAttribute('stroke-dashoffset', `${len * (1 - (t < 1 ? ease(t) : 1))}`);
    }
    arrow.setAttribute('opacity', at === 3 ? 1 : 0);
    for (let i = 0; i < 12; i++) {
      const b = bytes[i] ?? '';
      q(`p1-b${i}`).setAttribute('fill', b && b !== '…' ? '#e5efe6' : 'none');
      q(`p1-b${i}`).setAttribute('stroke', b && b !== '…' ? '#d3d9c6' : 'none');
      q(`p1-bt${i}`).textContent = b;
    }
    q('p1-what').textContent = what;
    q('p1-line').textContent = line;
    COLS.forEach((c, k) => {
      const p = r.parts[3 + k];
      const shown = at >= 6 + k;
      let v = shown ? p.value : '';
      if (v.length > 38) v = v.slice(0, 37) + '…';
      q(`p1-v${k}`).textContent = v;
      q(`p1-c${k}`).setAttribute('opacity', shown ? 1 : 0.35);
    });
    const text = r.says[at];
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => ROWS[ri].says.length, render, dur: (at) => (at === 3 ? 600 : 0), gap: () => 1700, ui });
  pick.buttons.forEach((b, i) => b.addEventListener('click', () => { ri = i; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="page1"]')) mount(img);
