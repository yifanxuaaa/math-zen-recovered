// The movable version of pages.svg: jump, don't scan.
// Top: the 40 rows of table t in rows.db laid end to end, as a file without pages would hold them
// (their real record sizes). To reach row 37 a reader must read every row before it, to learn
// where the next one starts. Bottom: the real rows.db, 6 pages of 4,096 bytes, with each page's
// role from SQLite's dbstat. Step 1 scans the lane, step 2 jumps to page 5 (row 37's
// leaf) in one move, step 3 slides in the 12 reserved bytes of each page, so P becomes U.
// The slider picks any page p to jump to. Without JavaScript the plain picture stays.
// Written by math-zen/tools/figures/building-sqlite-01-file-and-pages.py; do not edit by hand.
const SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 400 418\" width=\"400\" height=\"418\" font-family=\"'DM Sans', system-ui, sans-serif\" font-size=\"12\" fill=\"#5d6b60\">\n<title>Rows end to end against a file of 6 pages</title>\n<desc>Top: the 40 rows of table t laid end to end, row 37 marked. Bottom: rows.db as 6 pages of 4,096 bytes, with what each page holds: page 1 the schema leaf, page 2 the interior page of t, pages 3 to 6 the leaves of t.</desc>\n<defs><pattern id=\"pages-hatch\" width=\"4\" height=\"4\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><line x1=\"0\" y1=\"0\" x2=\"0\" y2=\"4\" stroke=\"#9aa59b\" stroke-width=\"2\"/></pattern></defs>\n<text x=\"20.0\" y=\"18.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">Without pages: the 40 rows of t, end to end</text>\n<text x=\"20.0\" y=\"34.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"10.5\">a hypothetical file: 11,659 bytes, one row after another</text>\n<g id=\"pages-row-1\">\n<rect x=\"20.0\" y=\"46.0\" width=\"21.8\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"30.9\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">1</text>\n</g>\n<g id=\"pages-row-2\">\n<rect x=\"41.8\" y=\"46.0\" width=\"30.9\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"57.2\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">2</text>\n</g>\n<g id=\"pages-row-3\">\n<rect x=\"72.6\" y=\"46.0\" width=\"39.9\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"92.6\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">3</text>\n</g>\n<g id=\"pages-row-4\">\n<rect x=\"112.5\" y=\"46.0\" width=\"48.8\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"136.9\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">4</text>\n</g>\n<g id=\"pages-row-5\">\n<rect x=\"161.3\" y=\"46.0\" width=\"57.8\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"190.2\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">5</text>\n</g>\n<g id=\"pages-row-6\">\n<rect x=\"219.1\" y=\"46.0\" width=\"17.6\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"227.9\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">6</text>\n</g>\n<g id=\"pages-row-7\">\n<rect x=\"236.7\" y=\"46.0\" width=\"26.6\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"250.0\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">7</text>\n</g>\n<g id=\"pages-row-8\">\n<rect x=\"263.3\" y=\"46.0\" width=\"35.5\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"281.1\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">8</text>\n</g>\n<g id=\"pages-row-9\">\n<rect x=\"298.8\" y=\"46.0\" width=\"44.5\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"321.1\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">9</text>\n</g>\n<g id=\"pages-row-10\">\n<rect x=\"343.4\" y=\"46.0\" width=\"36.6\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<rect x=\"20.0\" y=\"76.0\" width=\"16.9\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"361.7\" y=\"58.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">10</text>\n</g>\n<g id=\"pages-row-11\">\n<rect x=\"36.9\" y=\"76.0\" width=\"13.3\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"43.5\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">11</text>\n</g>\n<g id=\"pages-row-12\">\n<rect x=\"50.1\" y=\"76.0\" width=\"22.3\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"61.3\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">12</text>\n</g>\n<g id=\"pages-row-13\">\n<rect x=\"72.4\" y=\"76.0\" width=\"31.2\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"88.0\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">13</text>\n</g>\n<g id=\"pages-row-14\">\n<rect x=\"103.6\" y=\"76.0\" width=\"40.2\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"123.8\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">14</text>\n</g>\n<g id=\"pages-row-15\">\n<rect x=\"143.9\" y=\"76.0\" width=\"49.2\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"168.5\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">15</text>\n</g>\n<g id=\"pages-row-16\">\n<rect x=\"193.1\" y=\"76.0\" width=\"58.2\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"222.1\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">16</text>\n</g>\n<g id=\"pages-row-17\">\n<rect x=\"251.2\" y=\"76.0\" width=\"18.0\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"260.2\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">17</text>\n</g>\n<g id=\"pages-row-18\">\n<rect x=\"269.2\" y=\"76.0\" width=\"26.9\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"282.7\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">18</text>\n</g>\n<g id=\"pages-row-19\">\n<rect x=\"296.1\" y=\"76.0\" width=\"35.9\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"314.1\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">19</text>\n</g>\n<g id=\"pages-row-20\">\n<rect x=\"332.0\" y=\"76.0\" width=\"44.9\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"354.5\" y=\"88.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">20</text>\n</g>\n<g id=\"pages-row-21\">\n<rect x=\"376.9\" y=\"76.0\" width=\"3.1\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<rect x=\"20.0\" y=\"106.0\" width=\"50.8\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"45.4\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">21</text>\n</g>\n<g id=\"pages-row-22\">\n<rect x=\"70.8\" y=\"106.0\" width=\"13.7\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"77.6\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">22</text>\n</g>\n<g id=\"pages-row-23\">\n<rect x=\"84.5\" y=\"106.0\" width=\"22.6\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"95.8\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">23</text>\n</g>\n<g id=\"pages-row-24\">\n<rect x=\"107.1\" y=\"106.0\" width=\"31.6\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"122.9\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">24</text>\n</g>\n<g id=\"pages-row-25\">\n<rect x=\"138.7\" y=\"106.0\" width=\"40.6\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"159.0\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">25</text>\n</g>\n<g id=\"pages-row-26\">\n<rect x=\"179.3\" y=\"106.0\" width=\"49.6\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"204.1\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">26</text>\n</g>\n<g id=\"pages-row-27\">\n<rect x=\"228.9\" y=\"106.0\" width=\"58.5\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"258.1\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">27</text>\n</g>\n<g id=\"pages-row-28\">\n<rect x=\"287.4\" y=\"106.0\" width=\"18.3\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"296.6\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">28</text>\n</g>\n<g id=\"pages-row-29\">\n<rect x=\"305.7\" y=\"106.0\" width=\"27.3\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"319.4\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">29</text>\n</g>\n<g id=\"pages-row-30\">\n<rect x=\"333.0\" y=\"106.0\" width=\"36.3\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"351.2\" y=\"118.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">30</text>\n</g>\n<g id=\"pages-row-31\">\n<rect x=\"369.3\" y=\"106.0\" width=\"10.7\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<rect x=\"20.0\" y=\"136.0\" width=\"34.6\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"37.3\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">31</text>\n</g>\n<g id=\"pages-row-32\">\n<rect x=\"54.6\" y=\"136.0\" width=\"54.2\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"81.7\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">32</text>\n</g>\n<g id=\"pages-row-33\">\n<rect x=\"108.8\" y=\"136.0\" width=\"14.0\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"115.8\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">33</text>\n</g>\n<g id=\"pages-row-34\">\n<rect x=\"122.8\" y=\"136.0\" width=\"23.0\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"134.3\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">34</text>\n</g>\n<g id=\"pages-row-35\">\n<rect x=\"145.8\" y=\"136.0\" width=\"32.0\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"161.8\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">35</text>\n</g>\n<g id=\"pages-row-36\">\n<rect x=\"177.8\" y=\"136.0\" width=\"41.0\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"198.3\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">36</text>\n</g>\n<g id=\"pages-row-37\">\n<rect x=\"218.8\" y=\"136.0\" width=\"49.9\" height=\"18.0\" fill=\"#f6efe4\" stroke=\"#b2573f\" stroke-width=\"1.6\" class=\"pages-row\"/>\n<text x=\"243.7\" y=\"148.5\" text-anchor=\"middle\" fill=\"#b2573f\" font-size=\"8.5\" font-weight=\"700\">37</text>\n</g>\n<g id=\"pages-row-38\">\n<rect x=\"268.7\" y=\"136.0\" width=\"58.9\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"298.2\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">38</text>\n</g>\n<g id=\"pages-row-39\">\n<rect x=\"327.6\" y=\"136.0\" width=\"18.7\" height=\"18.0\" fill=\"#eef2ea\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"337.0\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">39</text>\n</g>\n<g id=\"pages-row-40\">\n<rect x=\"346.3\" y=\"136.0\" width=\"27.7\" height=\"18.0\" fill=\"#ffffff\" stroke=\"#5d6b60\" stroke-width=\"0.8\" class=\"pages-row\"/>\n<text x=\"360.2\" y=\"148.5\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"8.5\">40</text>\n</g>\n<g id=\"pages-scan\" transform=\"translate(20.0 46.0)\"><path d=\"M0 -9 L5 -2 L-5 -2 Z\" fill=\"#26392f\"/></g>\n<text x=\"20.0\" y=\"172.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pages-scan-count\" font-size=\"11.5\" font-weight=\"600\">rows read: 0</text>\n<text x=\"380.0\" y=\"172.0\" text-anchor=\"end\" fill=\"#b2573f\" font-size=\"11.5\">looking for row 37</text>\n<text x=\"20.0\" y=\"194.0\" text-anchor=\"start\" fill=\"#26392f\" font-size=\"13\" font-weight=\"600\">With pages: rows.db, 6 pages of P = 4,096 bytes</text>\n<text x=\"20.0\" y=\"210.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"10.5\">what each page holds, from SQLite’s dbstat</text>\n<rect x=\"20.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#e2e8f3\" id=\"pages-page-1\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"47.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 1</text>\n<text x=\"47.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">schema</text>\n<text x=\"47.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">leaf</text>\n<text x=\"28.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">0</text>\n<rect x=\"70.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-1\" opacity=\"0\"/>\n<rect x=\"81.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#efe2ec\" id=\"pages-page-2\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"108.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 2</text>\n<text x=\"108.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">t</text>\n<text x=\"108.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">interior</text>\n<text x=\"84.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">4,096</text>\n<rect x=\"131.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-2\" opacity=\"0\"/>\n<rect x=\"142.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#e5efe6\" id=\"pages-page-3\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"169.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 3</text>\n<text x=\"169.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">t leaf</text>\n<text x=\"169.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">rows 1–14</text>\n<text x=\"145.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">8,192</text>\n<rect x=\"192.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-3\" opacity=\"0\"/>\n<rect x=\"203.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#e5efe6\" id=\"pages-page-4\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"230.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 4</text>\n<text x=\"230.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">t leaf</text>\n<text x=\"230.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">rows 15–26</text>\n<text x=\"206.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">12,288</text>\n<rect x=\"253.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-4\" opacity=\"0\"/>\n<rect x=\"264.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#e5efe6\" id=\"pages-page-5\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"291.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 5</text>\n<text x=\"291.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">t leaf</text>\n<text x=\"291.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">rows 27–39</text>\n<text x=\"267.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">16,384</text>\n<rect x=\"314.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-5\" opacity=\"0\"/>\n<rect x=\"325.0\" y=\"222.0\" width=\"55.0\" height=\"72.0\" fill=\"#e5efe6\" id=\"pages-page-6\" stroke=\"#5d6b60\" stroke-width=\"1.1\" rx=\"3\"/>\n<text x=\"352.5\" y=\"237.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"10.5\" font-weight=\"600\">page 6</text>\n<text x=\"352.5\" y=\"253.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">t leaf</text>\n<text x=\"352.5\" y=\"265.0\" text-anchor=\"middle\" fill=\"#26392f\" font-size=\"9.5\">row 40</text>\n<text x=\"328.0\" y=\"288.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"8.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">20,480</text>\n<rect x=\"375.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"url(#pages-hatch)\" id=\"pages-res-6\" opacity=\"0\"/>\n<rect x=\"21.0\" y=\"223.0\" width=\"4.0\" height=\"70.0\" fill=\"#e9c99c\" stroke=\"#c08a4a\" stroke-width=\"0.8\"/>\n<path id=\"pages-arc\" d=\"M20 294\" fill=\"none\" stroke=\"#2d6a4f\" stroke-width=\"1.8\" stroke-dasharray=\"4 3\" opacity=\"0\"/>\n<circle id=\"pages-hop\" cx=\"20\" cy=\"294\" r=\"5\" fill=\"#2d6a4f\" stroke=\"#26392f\" stroke-width=\"1.2\" opacity=\"0\"/>\n<text x=\"20.0\" y=\"342.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pages-formula\" font-size=\"12.5\" font-family=\"ui-monospace, 'SF Mono', Menlo, monospace\">start(p) = (p − 1) · P</text>\n<text x=\"20.0\" y=\"360.0\" text-anchor=\"start\" fill=\"#26392f\" id=\"pages-reads\" font-size=\"11.5\" font-weight=\"600\">page reads: 0</text>\n<text x=\"20.0\" y=\"380.0\" text-anchor=\"start\" fill=\"#5d6b60\" id=\"pages-u\" font-size=\"11.5\">Each page also ends in R reserved bytes (Step on).</text>\n<text x=\"20.0\" y=\"400.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">Not to scale: the header strip on page 1 is 100 of 4,096 bytes,</text>\n<text x=\"20.0\" y=\"412.0\" text-anchor=\"start\" fill=\"#5d6b60\" font-size=\"9.5\">and each hatched reserved strip 12 bytes.</text>\n</svg>\n";
const ROWS = [{"id": 1, "pieces": [[20.0, 46, 21.8]]}, {"id": 2, "pieces": [[41.8, 46, 30.9]]}, {"id": 3, "pieces": [[72.6, 46, 39.9]]}, {"id": 4, "pieces": [[112.5, 46, 48.8]]}, {"id": 5, "pieces": [[161.3, 46, 57.8]]}, {"id": 6, "pieces": [[219.1, 46, 17.6]]}, {"id": 7, "pieces": [[236.7, 46, 26.6]]}, {"id": 8, "pieces": [[263.3, 46, 35.5]]}, {"id": 9, "pieces": [[298.8, 46, 44.5]]}, {"id": 10, "pieces": [[343.4, 46, 36.6], [20.0, 76, 16.9]]}, {"id": 11, "pieces": [[36.9, 76, 13.3]]}, {"id": 12, "pieces": [[50.1, 76, 22.3]]}, {"id": 13, "pieces": [[72.4, 76, 31.2]]}, {"id": 14, "pieces": [[103.6, 76, 40.2]]}, {"id": 15, "pieces": [[143.9, 76, 49.2]]}, {"id": 16, "pieces": [[193.1, 76, 58.2]]}, {"id": 17, "pieces": [[251.2, 76, 18.0]]}, {"id": 18, "pieces": [[269.2, 76, 26.9]]}, {"id": 19, "pieces": [[296.1, 76, 35.9]]}, {"id": 20, "pieces": [[332.0, 76, 44.9]]}, {"id": 21, "pieces": [[376.9, 76, 3.1], [20.0, 106, 50.8]]}, {"id": 22, "pieces": [[70.8, 106, 13.7]]}, {"id": 23, "pieces": [[84.5, 106, 22.6]]}, {"id": 24, "pieces": [[107.1, 106, 31.6]]}, {"id": 25, "pieces": [[138.7, 106, 40.6]]}, {"id": 26, "pieces": [[179.3, 106, 49.6]]}, {"id": 27, "pieces": [[228.9, 106, 58.5]]}, {"id": 28, "pieces": [[287.4, 106, 18.3]]}, {"id": 29, "pieces": [[305.7, 106, 27.3]]}, {"id": 30, "pieces": [[333.0, 106, 36.3]]}, {"id": 31, "pieces": [[369.3, 106, 10.7], [20.0, 136, 34.6]]}, {"id": 32, "pieces": [[54.6, 136, 54.2]]}, {"id": 33, "pieces": [[108.8, 136, 14.0]]}, {"id": 34, "pieces": [[122.8, 136, 23.0]]}, {"id": 35, "pieces": [[145.8, 136, 32.0]]}, {"id": 36, "pieces": [[177.8, 136, 41.0]]}, {"id": 37, "pieces": [[218.8, 136, 49.9]]}, {"id": 38, "pieces": [[268.7, 136, 58.9]]}, {"id": 39, "pieces": [[327.6, 136, 18.7]]}, {"id": 40, "pieces": [[346.3, 136, 27.7]]}];
const PAGES = [{"p": 1, "role": ["schema", "leaf"]}, {"p": 2, "role": ["t", "interior"]}, {"p": 3, "role": ["t leaf", "rows 1–14"]}, {"p": 4, "role": ["t leaf", "rows 15–26"]}, {"p": 5, "role": ["t leaf", "rows 27–39"]}, {"p": 6, "role": ["t leaf", "row 40"]}];
const P = 4096;
const R = 12;
const U = 4084;
const TARGET = 37;
const TARGET_PAGE = 5;
const GEOM = {"x0": 20, "w": 55.0, "gap": 6, "y": 222, "h": 72};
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

const pageX = (p) => GEOM.x0 + (p - 1) * (GEOM.w + GEOM.gap);
const roleText = (p) => {
  const r = PAGES[p - 1].role;
  if (r[0] === 'schema') return 'page 1 starts with the 100-byte header, then holds the schema: the list of tables (Lesson 4)';
  if (r[1] === 'interior') return `page ${p} is table t’s interior page: it says which leaf holds which rows (Lesson 3)`;
  return `page ${p} is a leaf of table t and holds ${r[1]}`;
};

function mount(img) {
  const figure = html('figure', 'live pages-live');
  const view = inline(SVG);
  view.setAttribute('role', 'img');
  view.setAttribute('aria-label', `Rows end to end, against rows.db as ${PAGES.length} pages of ${num(P)} bytes.`);
  const q = (id) => view.getElementById(id);
  const scan = q('pages-scan');
  const scanCount = q('pages-scan-count');
  const arc = q('pages-arc');
  const hop = q('pages-hop');
  const formula = q('pages-formula');
  const reads = q('pages-reads');
  const usable = q('pages-u');

  const slider = html('input');
  Object.assign(slider, { type: 'range', min: '1', max: String(PAGES.length), step: '1', value: String(TARGET_PAGE) });
  slider.setAttribute('aria-label', 'Page p to jump to');
  const label = html('label', null, `p = ${TARGET_PAGE}`);
  const ui = controls([label, slider]);
  const say = html('p', 'live-say');
  say.setAttribute('aria-live', 'polite');
  figure.append(view, ui.bar, say);

  let p = TARGET_PAGE;
  const HOPS = TARGET;

  function rowsRead(n) {
    ROWS.forEach((row, i) => {
      const g = q(`pages-row-${row.id}`);
      for (const r of g.querySelectorAll('rect')) {
        if (row.id === TARGET) continue;
        r.setAttribute('fill', i < n ? '#d9e6d6' : (row.id % 2 ? '#eef2ea' : '#ffffff'));
      }
    });
    const at = Math.min(Math.max(n, 1), ROWS.length) - 1;
    const [x, y] = ROWS[at].pieces[0];
    set(scan, { transform: `translate(${x} ${y})` });
    scanCount.textContent = `rows read: ${n}`;
  }

  function jump(t) {
    const x1 = GEOM.x0;
    const x2 = pageX(p);
    const y = GEOM.y + GEOM.h;
    const depth = 8 + Math.min(26, (x2 - x1) / 9);
    set(arc, { d: `M${x1} ${y} Q ${(x1 + x2) / 2} ${y + 2 * depth} ${x2} ${y}`, opacity: t > 0 ? 1 : 0 });
    const k = ease(t);
    const mx = (x1 + x2) / 2;
    const bx = (1 - k) ** 2 * x1 + 2 * (1 - k) * k * mx + k * k * x2;
    const by = (1 - k) ** 2 * y + 2 * (1 - k) * k * (y + 2 * depth) + k * k * y;
    set(hop, { cx: bx.toFixed(1), cy: by.toFixed(1), opacity: 1 });
    for (const page of PAGES) {
      const r = q(`pages-page-${page.p}`);
      const on = page.p === p && t >= 1;
      r.setAttribute('stroke', on ? '#2d6a4f' : '#5d6b60');
      r.setAttribute('stroke-width', on ? 2.4 : 1.1);
    }
    formula.textContent = `start(${p}) = (${p} − 1) · ${num(P)} = ${num((p - 1) * P)}`;
    reads.textContent = `page reads: ${t >= 1 ? 1 : 0}`;
  }

  function reserved(t) {
    for (const page of PAGES) {
      const r = q(`pages-res-${page.p}`);
      set(r, { opacity: t, transform: `translate(${(1 - ease(t)) * 14} 0)` });
    }
    usable.textContent = t > 0 ? `U = P − R = ${num(P)} − ${R} = ${num(U)} usable bytes in every page` : 'Each page also ends in R reserved bytes (Step on).';
    usable.style.fill = t > 0 ? '#26392f' : '#5d6b60';
  }

  function render(at, t) {
    rowsRead(at === 0 ? 0 : at === 1 ? Math.round(t * HOPS) : HOPS);
    if (at < 2) {
      set(arc, { opacity: 0 });
      set(hop, { opacity: 0 });
      for (const page of PAGES) set(q(`pages-page-${page.p}`), { stroke: '#5d6b60', 'stroke-width': 1.1 });
      formula.textContent = 'start(p) = (p − 1) · P';
      reads.textContent = 'page reads: 0';
    } else jump(at === 2 ? t : 1);
    reserved(at === 3 ? t : at > 3 ? 1 : 0);
    let text;
    if (at === 0) text = `Where is row ${TARGET}? Without pages (top), nothing says where a row starts: you read row 1 to learn where row 2 begins, and so on. With pages (bottom), where a page starts is arithmetic. Press Play or Step.`;
    else if (at === 1 && t < 1) text = `Reading row ${Math.max(1, Math.round(t * HOPS))} to learn where the next row starts…`;
    else if (at === 1) text = `${HOPS} reads to reach row ${TARGET}. The cost grows with how far into the file the row is: in the 45 MB test file, 400,000 rows, a row near the end would take hundreds of thousands of reads.`;
    else if (at === 2) text = p === TARGET_PAGE
      ? `Row ${TARGET} is on page ${p}; page 2, the table’s interior page, says which leaf holds which rows (Lesson 3). Getting there is arithmetic: (${p} − 1) · ${num(P)} = ${num((p - 1) * P)}, then one read of ${num(P)} bytes. Move the slider to jump to any page.`
      : `Page ${p}: start(${p}) = ${num((p - 1) * P)}, one read, whichever page it is. ${roleText(p)[0].toUpperCase()}${roleText(p).slice(1)}.`;
    else text = `${p === TARGET_PAGE ? '' : `Page ${p} starts at ${num((p - 1) * P)}. `}Every page ends in R = ${R} reserved bytes that SQLite leaves alone (this sqlite3, Apple’s, reserves them). So a page has U = ${num(P)} − ${R} = ${num(U)} usable bytes, and from now on the space in a page is U, never P. Pages still start at (p − 1) · P.`;
    if (say.textContent !== text) say.textContent = text;
  }

  const run = stepper({ count: 4, render, dur: (at) => (at === 1 ? HOPS * 110 : at === 2 ? 900 : 700), ui });
  slider.addEventListener('input', () => {
    p = Number(slider.value);
    label.textContent = `p = ${p}`;
    if (run.at >= 3) run.redraw(); // the reserved strips stay; the jump is drawn at once
    else run.jump(2);
  });
  (img.closest('p') ?? img).replaceWith(figure);
}

for (const img of document.querySelectorAll('img[data-live="pages"]')) mount(img);
