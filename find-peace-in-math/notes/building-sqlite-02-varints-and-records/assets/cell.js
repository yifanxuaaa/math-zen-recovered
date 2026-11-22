// The movable version of cell.svg: decode a row.
// The bytes of each cell on page 2 of values.db, where minisql's trace says the cell starts
// (tag minisql-02, `.rows 2`). Step goes through them as record_print does: the payload size and the
// rowid (two varints), the record's header size, then each serial type with the value it points
// to, ending with the line minisql printed. The row buttons pick another cell. Nothing moves
// until Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 266\" width=\"400\" height=\"266\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>One cell of values.db, decoded byte by byte</title>\n<desc>The bytes of one cell on page 2 of values.db, coloured by what they are: the payload size, the rowid, the record header size, and each column’s serial type with its value; below, what each part means and the line minisql prints.</desc>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-title\" font-size=\"13\" font-weight=\"600\"></text>\n<g id=\"cell-row-0\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,072</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-0-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0a</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-0-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-0-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">17</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-0-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2a</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">68</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">65</text>\n<rect x=\"334.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6c</text>\n<rect x=\"366.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"380.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6c</text>\n<text x=\"40.0\" y=\"86.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,083</text>\n<rect x=\"46.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6f</text>\n</g>\n<g id=\"cell-row-1\" display=\"none\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,051</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-1-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-1-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">02</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-1-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">03</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">15</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">07</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">ff</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">7f</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">ff</text>\n<rect x=\"334.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">69</text>\n<rect x=\"366.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"380.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">74</text>\n<text x=\"40.0\" y=\"86.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,062</text>\n<rect x=\"46.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">27</text>\n<rect x=\"78.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">73</text>\n<rect x=\"110.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b13\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">3f</text>\n<rect x=\"142.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b14\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">f8</text>\n<rect x=\"174.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b15\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"206.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b16\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"238.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b17\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"270.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b18\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"302.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b19\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"334.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b20\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n</g>\n<g id=\"cell-row-2\" display=\"none\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,042</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-2-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">06</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-2-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">82</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-2-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2c</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-2-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">08</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">10</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-2-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">09</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">ca</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">fe</text>\n</g>\n<rect x=\"20.0\" y=\"119.0\" width=\"10.0\" height=\"10.0\" fill=\"#ece7e0\" id=\"cell-sw-0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"128.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-0\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">payload size   0a  →  10 bytes follow after the rowid</text>\n<rect x=\"20.0\" y=\"135.0\" width=\"10.0\" height=\"10.0\" fill=\"#e2e8f3\" id=\"cell-sw-1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"144.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-1\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">rowid          01  →  1</text>\n<rect x=\"20.0\" y=\"151.0\" width=\"10.0\" height=\"10.0\" fill=\"#f1edd2\" id=\"cell-sw-2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"160.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-2\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">header size    04  →  4 bytes, this one included</text>\n<rect x=\"20.0\" y=\"167.0\" width=\"10.0\" height=\"10.0\" fill=\"#e5efe6\" id=\"cell-sw-3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"176.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-3\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">a: type 1 = a 1-byte integer  →  42</text>\n<rect x=\"20.0\" y=\"183.0\" width=\"10.0\" height=\"10.0\" fill=\"#f3e6d4\" id=\"cell-sw-4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"192.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-4\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">b: type 23 = text of (23 − 13)/2 = 5 bytes  →  'hello'</text>\n<rect x=\"20.0\" y=\"199.0\" width=\"10.0\" height=\"10.0\" fill=\"#efe2ec\" id=\"cell-sw-5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-5\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">c: type 0 = NULL, no bytes  →  NULL</text>\n<text x=\"20.0\" y=\"250.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"cell-out\" font-size=\"11\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">./minisql values.db .rows 2  →  1,42,'hello',NULL</text>\n</svg>\n";
const CELLS = [{"rowid": 1, "offset": 4072, "bytes": [10, 1, 4, 1, 23, 0, 42, 104, 101, 108, 108, 111], "line": "1,42,'hello',NULL", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "payload size   0a  →  10 bytes follow after the rowid", "say": "The cell starts with a varint: the payload size. 0a has its top bit clear, so it is one byte: the record after the rowid is 10 bytes long."}, {"label": "rowid", "ranges": [[1, 2]], "fill": "#e2e8f3", "line": "rowid          01  →  1", "say": "Then the rowid, another varint. 01: one byte, the value itself."}, {"label": "header size", "ranges": [[2, 3]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 bytes of serial types follow, and the values start right after them."}, {"label": "column a", "ranges": [[3, 4], [6, 7]], "fill": "#e5efe6", "line": "a: type 1 = a 1-byte integer  →  42", "say": "Column a: serial type 1 is a 1-byte integer; the next 1 byte, 2a, is 42."}, {"label": "column b", "ranges": [[4, 5], [7, 12]], "fill": "#f3e6d4", "line": "b: type 23 = text of (23 − 13)/2 = 5 bytes  →  'hello'", "say": "Column b: serial type 23 is text of (23 − 13)/2 = 5 bytes; the next 5 bytes, 68 65 6c 6c 6f, are 'hello'."}, {"label": "column c", "ranges": [[5, 6], [12, 12]], "fill": "#efe2ec", "line": "c: type 0 = NULL, no bytes  →  NULL", "say": "Column c: serial type 0 is NULL, no bytes; no bytes are read: the value is NULL."}]}, {"rowid": 2, "offset": 4051, "bytes": [19, 2, 4, 3, 21, 7, 255, 127, 255, 105, 116, 39, 115, 63, 248, 0, 0, 0, 0, 0, 0], "line": "2,-32769,'it''s',1.5", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "payload size   13  →  19 bytes follow after the rowid", "say": "The cell starts with a varint: the payload size. 13 has its top bit clear, so it is one byte: the record after the rowid is 19 bytes long."}, {"label": "rowid", "ranges": [[1, 2]], "fill": "#e2e8f3", "line": "rowid          02  →  2", "say": "Then the rowid, another varint. 02: one byte, the value itself."}, {"label": "header size", "ranges": [[2, 3]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 bytes of serial types follow, and the values start right after them."}, {"label": "column a", "ranges": [[3, 4], [6, 9]], "fill": "#e5efe6", "line": "a: type 3 = a 3-byte integer  →  -32769", "say": "Column a: serial type 3 is a 3-byte integer; the next 3 bytes, ff 7f ff, are -32769. Its first byte has the top bit set, so it is negative (see sign extension below)."}, {"label": "column b", "ranges": [[4, 5], [9, 13]], "fill": "#f3e6d4", "line": "b: type 21 = text of (21 − 13)/2 = 4 bytes  →  'it''s'", "say": "Column b: serial type 21 is text of (21 − 13)/2 = 4 bytes; the next 4 bytes, 69 74 27 73, are 'it''s'. The quote inside is doubled when printed, as SQL writes it."}, {"label": "column c", "ranges": [[5, 6], [13, 21]], "fill": "#efe2ec", "line": "c: type 7 = a double, 8 bytes  →  1.5", "say": "Column c: serial type 7 is a double, 8 bytes; the next 8 bytes, 3f f8 00 00 00 00 00 00, are 1.5. The 8 bytes are an IEEE 754 double, most significant byte first."}]}, {"rowid": 300, "offset": 4042, "bytes": [6, 130, 44, 4, 8, 16, 9, 202, 254], "line": "300,0,X'cafe',1", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "payload size   06  →  6 bytes follow after the rowid", "say": "The cell starts with a varint: the payload size. 06 has its top bit clear, so it is one byte: the record after the rowid is 6 bytes long."}, {"label": "rowid", "ranges": [[1, 3]], "fill": "#e2e8f3", "line": "rowid          82 2c  →  300", "say": "Then the rowid, another varint. 82 2c is two bytes: the first has its top bit set, so (0x02 << 7) | 0x2c = 300."}, {"label": "header size", "ranges": [[3, 4]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 bytes of serial types follow, and the values start right after them."}, {"label": "column a", "ranges": [[4, 5], [7, 7]], "fill": "#e5efe6", "line": "a: type 8 = the integer 0, no bytes  →  0", "say": "Column a: serial type 8 is the integer 0, no bytes; no bytes are read: the value is 0."}, {"label": "column b", "ranges": [[5, 6], [7, 9]], "fill": "#f3e6d4", "line": "b: type 16 = a blob of (16 − 12)/2 = 2 bytes  →  X'cafe'", "say": "Column b: serial type 16 is a blob of (16 − 12)/2 = 2 bytes; the next 2 bytes, ca fe, are X'cafe'."}, {"label": "column c", "ranges": [[6, 7], [9, 9]], "fill": "#efe2ec", "line": "c: type 9 = the integer 1, no bytes  →  1", "say": "Column c: serial type 9 is the integer 1, no bytes; no bytes are read: the value is 1."}]}];
const PER_ROW = 11;
const TITLE = "Cell {i} of page 2: rowid {rowid}, {n} bytes at offset {offset}";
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
const set = (node, attrs) => { for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value); };
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (n) => n.toLocaleString('en-US');
const ease = (t) => 1 - (1 - t) ** 3;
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

function mount(img) {
  const figure = html('figure', 'live cell-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of one cell, coloured part by part as they are decoded.');
  const q = (id) => view.getElementById(id);
  const rows = html('div', 'live-choice');
  rows.append(html('span', null, 'Row'));
  const rowButtons = CELLS.map((c, r) => {
    const b = html('button', null, `rowid ${c.rowid}`);
    b.type = 'button';
    rows.append(b);
    return b;
  });
  const options = html('div', 'live-options');
  options.append(rows);
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, options, ui.bar, say);
  let row = 0;

  function render(at, t) {
    const c = CELLS[row];
    rowButtons.forEach((b, r) => b.setAttribute('aria-pressed', String(r === row)));
    CELLS.forEach((_, r) => q(`cell-row-${r}`).setAttribute('display', r === row ? 'inline' : 'none'));
    q('cell-title').textContent = TITLE.replace('{i}', row).replace('{rowid}', c.rowid).replace('{n}', c.bytes.length).replace('{offset}', num(c.offset));
    const fill = new Array(c.bytes.length).fill(null);
    const hot = new Set();
    c.parts.forEach((p, k) => {
      if (k >= at) return;
      for (const [a, z] of p.ranges) for (let i = a; i < z; i += 1) { fill[i] = p.fill; if (k === at - 1) hot.add(i); }
    });
    c.bytes.forEach((_, i) => {
      const box = q(`cell-${row}-b${i}`);
      box.setAttribute('fill', fill[i] ?? '#ffffff');
      const pulse = hot.has(i) && t < 1 ? 1 + 1.2 * Math.sin(Math.PI * t) : 0;
      box.setAttribute('stroke', hot.has(i) ? '#2d6a4f' : '#d3d9c6');
      box.setAttribute('stroke-width', hot.has(i) ? 2 + pulse : 1);
    });
    for (let k = 0; k < 6; k += 1) {
      const p = c.parts[k];
      const shown = p && k < at;
      q(`cell-line-${k}`).textContent = shown ? p.line : '';
      q(`cell-line-${k}`).style.whiteSpace = 'pre';
      q(`cell-line-${k}`).style.fontWeight = shown && k === at - 1 ? 700 : 400;
      const sw = q(`cell-sw-${k}`);
      sw.setAttribute('fill', shown ? p.fill : 'none');
      sw.setAttribute('stroke', shown ? '#d3d9c6' : 'none');
    }
    const done = at > c.parts.length;
    q('cell-out').textContent = done ? `./minisql values.db .rows 2  →  ${c.line}` : '';
    let text;
    if (at === 0) text = `Cell ${row} of page 2, as the cell pointer found it: ${c.bytes.length} bytes, and nothing yet says where one value ends and the next begins. Press Play or Step to read them in order.`;
    else if (!done) text = c.parts[at - 1].say;
    else text = `Every byte of the cell is used, and in one pass from left to right. minisql prints the rowid, then each value in SQL’s quote style: ${c.line}`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => CELLS[row].parts.length + 2, render, dur: (at) => (at === 0 ? 0 : 600), gap: () => 1700, ui });
  rowButtons.forEach((b, r) => b.addEventListener('click', () => { row = r; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cell"]')) mount(img);
