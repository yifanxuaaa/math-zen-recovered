// The movable version of cell.svg: read a row back.
// The bytes of each cell on page 2 of pets.db, where minisql's trace says the cell starts
// (tag minisql-02, `.rows 2`). Step goes through them as minisql does: the record size and the rowid
// (two varints), the record's header size, then each serial type with the value it points to,
// ending with the line minisql printed. The row buttons pick another cell. Nothing moves until
// Play or Step; without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-02-varints-and-records.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 266\" width=\"400\" height=\"266\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>One cell of pets.db, decoded byte by byte</title>\n<desc>The bytes of one cell on page 2 of pets.db, coloured by what they are: the record size, the rowid, the header size, and each column’s serial type with its value; below, what each part means and the line minisql prints.</desc>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-title\" font-size=\"13\" font-weight=\"600\"></text>\n<g id=\"cell-row-0\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,071</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-0-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0b</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-0-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-0-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-0-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">52</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">65</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-0-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">78</text>\n<rect x=\"334.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">64</text>\n<rect x=\"366.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"380.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6f</text>\n<text x=\"40.0\" y=\"86.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,082</text>\n<rect x=\"46.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-0-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">67</text>\n<rect x=\"78.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-0-b12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">03</text>\n</g>\n<g id=\"cell-row-1\" display=\"none\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,059</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-1-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0a</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-1-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">02</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-1-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">13</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-1-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">00</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">54</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6f</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-1-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">6d</text>\n<rect x=\"334.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">63</text>\n<rect x=\"366.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"380.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">61</text>\n<text x=\"40.0\" y=\"86.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,070</text>\n<rect x=\"46.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-1-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">74</text>\n</g>\n<g id=\"cell-row-2\" display=\"none\">\n<text x=\"40.0\" y=\"52.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,040</text>\n<rect x=\"46.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#ece7e0\" id=\"cell-2-b0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">11</text>\n<rect x=\"78.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e2e8f3\" id=\"cell-2-b1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">03</text>\n<rect x=\"110.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f1edd2\" id=\"cell-2-b2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">04</text>\n<rect x=\"142.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">1d</text>\n<rect x=\"174.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">15</text>\n<rect x=\"206.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-2-b5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">01</text>\n<rect x=\"238.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b6\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">50</text>\n<rect x=\"270.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b7\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">69</text>\n<rect x=\"302.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b8\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"316.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">70</text>\n<rect x=\"334.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b9\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"348.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2c</text>\n<rect x=\"366.0\" y=\"34.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b10\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"380.5\" y=\"51.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">20</text>\n<text x=\"40.0\" y=\"86.0\" text-anchor=\"end\" fill=\"#5d6b60\" font-size=\"8.6\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,051</text>\n<rect x=\"46.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b11\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"60.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4a</text>\n<rect x=\"78.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b12\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"92.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">72</text>\n<rect x=\"110.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#e5efe6\" id=\"cell-2-b13\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"124.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">2e</text>\n<rect x=\"142.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b14\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"156.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">62</text>\n<rect x=\"174.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b15\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"188.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">69</text>\n<rect x=\"206.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b16\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"220.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">72</text>\n<rect x=\"238.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#f3e6d4\" id=\"cell-2-b17\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"252.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">64</text>\n<rect x=\"270.0\" y=\"68.0\" width=\"29.0\" height=\"26.0\" fill=\"#efe2ec\" id=\"cell-2-b18\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"3\"/>\n<text x=\"284.5\" y=\"85.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"12\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">02</text>\n</g>\n<rect x=\"20.0\" y=\"119.0\" width=\"10.0\" height=\"10.0\" fill=\"#ece7e0\" id=\"cell-sw-0\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"128.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-0\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">record size    0b  →  11 bytes after the rowid</text>\n<rect x=\"20.0\" y=\"135.0\" width=\"10.0\" height=\"10.0\" fill=\"#e2e8f3\" id=\"cell-sw-1\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"144.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-1\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">rowid          01  →  1</text>\n<rect x=\"20.0\" y=\"151.0\" width=\"10.0\" height=\"10.0\" fill=\"#f1edd2\" id=\"cell-sw-2\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"160.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-2\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">header size    04  →  4 bytes, this one included</text>\n<rect x=\"20.0\" y=\"167.0\" width=\"10.0\" height=\"10.0\" fill=\"#e5efe6\" id=\"cell-sw-3\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"176.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-3\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">name: type 19 = text of (19 − 13)/2 = 3 bytes  →  'Rex'</text>\n<rect x=\"20.0\" y=\"183.0\" width=\"10.0\" height=\"10.0\" fill=\"#f3e6d4\" id=\"cell-sw-4\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"192.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-4\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">kind: type 19 = text of (19 − 13)/2 = 3 bytes  →  'dog'</text>\n<rect x=\"20.0\" y=\"199.0\" width=\"10.0\" height=\"10.0\" fill=\"#efe2ec\" id=\"cell-sw-5\" stroke=\"#d3d9c6\" stroke-width=\"1\" rx=\"2\"/>\n<text x=\"36.0\" y=\"208.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"cell-line-5\" font-size=\"10\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\" xml:space=\"preserve\">age: type 1 = a 1-byte integer  →  3</text>\n<text x=\"20.0\" y=\"250.0\" text-anchor=\"start\" fill=\"#2d6a4f\" id=\"cell-out\" font-size=\"11\" font-weight=\"600\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">./minisql pets.db .rows 2  →  1,'Rex','dog',3</text>\n</svg>\n";
const CELLS = [{"rowid": 1, "offset": 4071, "bytes": [11, 1, 4, 19, 19, 1, 82, 101, 120, 100, 111, 103, 3], "line": "1,'Rex','dog',3", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "record size    0b  →  11 bytes after the rowid", "say": "A cell starts with a varint: the size of the record (SQLite calls it the payload). 0b has its top bit clear, so it is one byte: 11."}, {"label": "rowid", "ranges": [[1, 2]], "fill": "#e2e8f3", "line": "rowid          01  →  1", "say": "Then the rowid, another varint: 01, one byte, the value itself."}, {"label": "header size", "ranges": [[2, 3]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 serial types follow, and the values start right after them."}, {"label": "name", "ranges": [[3, 4], [6, 9]], "fill": "#e5efe6", "line": "name: type 19 = text of (19 − 13)/2 = 3 bytes  →  'Rex'", "say": "Column name: serial type 19 is text of (19 − 13)/2 = 3 bytes; the next 3 bytes, 52 65 78, are 'Rex'."}, {"label": "kind", "ranges": [[4, 5], [9, 12]], "fill": "#f3e6d4", "line": "kind: type 19 = text of (19 − 13)/2 = 3 bytes  →  'dog'", "say": "Column kind: serial type 19 is text of (19 − 13)/2 = 3 bytes; the next 3 bytes, 64 6f 67, are 'dog'."}, {"label": "age", "ranges": [[5, 6], [12, 13]], "fill": "#efe2ec", "line": "age: type 1 = a 1-byte integer  →  3", "say": "Column age: serial type 1 is a 1-byte integer; the next 1 byte, 03, is 3."}]}, {"rowid": 2, "offset": 4059, "bytes": [10, 2, 4, 19, 19, 0, 84, 111, 109, 99, 97, 116], "line": "2,'Tom','cat',NULL", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "record size    0a  →  10 bytes after the rowid", "say": "A cell starts with a varint: the size of the record (SQLite calls it the payload). 0a has its top bit clear, so it is one byte: 10."}, {"label": "rowid", "ranges": [[1, 2]], "fill": "#e2e8f3", "line": "rowid          02  →  2", "say": "Then the rowid, another varint: 02, one byte, the value itself."}, {"label": "header size", "ranges": [[2, 3]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 serial types follow, and the values start right after them."}, {"label": "name", "ranges": [[3, 4], [6, 9]], "fill": "#e5efe6", "line": "name: type 19 = text of (19 − 13)/2 = 3 bytes  →  'Tom'", "say": "Column name: serial type 19 is text of (19 − 13)/2 = 3 bytes; the next 3 bytes, 54 6f 6d, are 'Tom'."}, {"label": "kind", "ranges": [[4, 5], [9, 12]], "fill": "#f3e6d4", "line": "kind: type 19 = text of (19 − 13)/2 = 3 bytes  →  'cat'", "say": "Column kind: serial type 19 is text of (19 − 13)/2 = 3 bytes; the next 3 bytes, 63 61 74, are 'cat'."}, {"label": "age", "ranges": [[5, 6], [12, 12]], "fill": "#efe2ec", "line": "age: type 0 = NULL, no bytes  →  NULL", "say": "Column age: serial type 0 is NULL, no bytes; no bytes are read: the value is NULL."}]}, {"rowid": 3, "offset": 4040, "bytes": [17, 3, 4, 29, 21, 1, 80, 105, 112, 44, 32, 74, 114, 46, 98, 105, 114, 100, 2], "line": "3,'Pip, Jr.','bird',2", "parts": [{"label": "payload size", "ranges": [[0, 1]], "fill": "#ece7e0", "line": "record size    11  →  17 bytes after the rowid", "say": "A cell starts with a varint: the size of the record (SQLite calls it the payload). 11 has its top bit clear, so it is one byte: 17."}, {"label": "rowid", "ranges": [[1, 2]], "fill": "#e2e8f3", "line": "rowid          03  →  3", "say": "Then the rowid, another varint: 03, one byte, the value itself."}, {"label": "header size", "ranges": [[2, 3]], "fill": "#f1edd2", "line": "header size    04  →  4 bytes, this one included", "say": "The record begins. Its first varint is the size of its header, 4 bytes counting itself: so 3 serial types follow, and the values start right after them."}, {"label": "name", "ranges": [[3, 4], [6, 14]], "fill": "#e5efe6", "line": "name: type 29 = text of (29 − 13)/2 = 8 bytes  →  'Pip, Jr.'", "say": "Column name: serial type 29 is text of (29 − 13)/2 = 8 bytes; the next 8 bytes, 50 69 70 2c 20 4a 72 2e, are 'Pip, Jr.'."}, {"label": "kind", "ranges": [[4, 5], [14, 18]], "fill": "#f3e6d4", "line": "kind: type 21 = text of (21 − 13)/2 = 4 bytes  →  'bird'", "say": "Column kind: serial type 21 is text of (21 − 13)/2 = 4 bytes; the next 4 bytes, 62 69 72 64, are 'bird'."}, {"label": "age", "ranges": [[5, 6], [18, 19]], "fill": "#efe2ec", "line": "age: type 1 = a 1-byte integer  →  2", "say": "Column age: serial type 1 is a 1-byte integer; the next 1 byte, 02, is 2."}]}];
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

function mount(img) {
  const figure = html('figure', 'live cell-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', 'The bytes of one cell, coloured part by part as they are decoded.');
  const q = (id) => view.getElementById(id);
  const pick = choices('Row', CELLS.map((c) => `rowid ${c.rowid}`));
  const ui = controls();
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, pick.options, ui.bar, say);
  let row = 0;

  function render(at, t) {
    const c = CELLS[row];
    pick.buttons.forEach((b, r) => b.setAttribute('aria-pressed', String(r === row)));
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
    q('cell-out').textContent = done ? `./minisql pets.db .rows 2  →  ${c.line}` : '';
    let text;
    if (at === 0) text = `Cell ${row} of page 2, as the page found it: ${c.bytes.length} bytes. Press Play or Step to read them the way minisql does, left to right.`;
    else if (!done) text = c.parts[at - 1].say;
    else text = `Every byte of the cell is used, in one pass from left to right. minisql prints the rowid, then each value: ${c.line}`;
    if (say.textContent !== text) say.textContent = text;
  }
  const run = stepper({ count: () => CELLS[row].parts.length + 2, render, dur: (at) => (at === 0 ? 0 : 600), gap: () => 1700, ui });
  pick.buttons.forEach((b, r) => b.addEventListener('click', () => { row = r; run.jump(0); }));
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="cell"]')) mount(img);
