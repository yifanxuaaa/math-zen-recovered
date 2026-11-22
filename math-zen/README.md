# Math Zen

The site for **mathzen.me**: a main page with four corners (Deep Learning, Algorithms & Data Structures, Databases, LayerFS), one topic page per corner, and the paper readings and notes published so far. Only Deep Learning has pages yet; the other three corners are placeholders.

This file says how things are done. The rules, and what the author has decided so far, are in [AGENTS.md](AGENTS.md).

## Run it

Install the tools once, then start local dev mode:

```sh
npm --prefix tools install
node tools/dev.mjs
```

Open http://127.0.0.1:8765/. Dev mode serves the site, rebuilds an article when its wiki page is saved, and reloads the browser.

To rebuild the articles without the server, run `node tools/build.mjs`. After changing anything in `tools/`, restart dev mode: it keeps running the build it started with.

**Publishing.** The site is plain static files. Upload everything in this folder except `tools/` and `archive/`. Nothing in dev mode is part of the published site.

## Where pages come from

- **Written by hand**: `index.html` (main page) and the topic pages, one per corner: `topics/deep-learning/`, `topics/algorithms/`, `topics/databases/` and `topics/layerfs/`. A corner's page groups its pages by subject (an `h2` per subject, an `h3` per smaller group) and lists every page; the ones not published yet are plain, muted rows. When you publish a page, turn its row into a link. The build fills in one thing on a topic page: the tags on each row.
- **Built from the wiki**: every page listed in `tools/pages.json`, from the Markdown in `../find-peace-in-math/`. To publish another paper or note, add its wiki path to that list. Links to wiki pages that are not published yet are shown as plain text.

## Writing an article in the wiki

Start a new page from a template in the wiki: `../find-peace-in-math/templates/paper.md` or `templates/note.md`. Each says at the top how to use it. The finished examples are the Generative Adversarial Nets paper and the Lagrange Multipliers note.

| You want | Write this in the wiki page |
| --- | --- |
| A link to a note or another paper | An ordinary Markdown link to its `index.md`. Note links get a green tint and open in a side panel. |
| A link to another spot on the same page | `[ELBO](#elbo)` |
| A named point to link to | A heading, or `<a id="elbo"></a>` on the line before a bold lead-in line. It is listed by the words before its colon: `**Theorem 1: For any generator ...**` appears as "Theorem 1" |
| "Read first" papers | Links to papers under `## Prerequisites` (notes listed there are not shown) |
| The page's status | `status: "draft"` in the front matter: `reading`, `draft`, `formula` (the note is only its formula, shown as "Formula only") or `complete`. It shows as a tag under the title and on the topic page. A page that a topic page names but that is not published yet shows as Planned. |
| Your own tags for a page | `tags: ["Adversarial", "Minimax game", "Deep fake"]` in the front matter, written as they should read. They show under the title and on the topic page. |
| Authors under the title | `paper_authors: ["First Author", "Second Author"]` in the front matter |
| The year beside the authors | read from an arXiv `paper_url`; for any other link, `paper_year: 1989` in the front matter |
| A picture | An ordinary Markdown image, PNG or SVG, kept in the page's `assets/` folder. Write a real description as the alt text. |
| Two pictures to compare | Two Markdown images on consecutive lines. They sit side by side when there is room and stack when there is not. |
| A theorem or other statement in a box | A Markdown quote (`> ` at the start of each line), with the `<a id>` line and the bold lead-in inside it. |
| A theorem and its proof as one block | Nothing more to write. A statement box followed by its Idea, its proofs and a line that starts with a bold **So** is drawn as one bounded block. The block ends after the So line, or at the next statement or heading. |
| A proof in steps | An ordinary numbered list. Each item is a one-line reason, a blank line, then the formula as an indented `$$` block. Write one move per step and start a continuing line with `=`. A second list that starts at `5.` carries on the numbering. Colour only what a step changes or cancels: `\textcolor{#2d6a4f}{...}` for what is new, `\textcolor{#b2573f}{...}` for terms that cancel. End the last formula with `\qquad \blacksquare`. |
| A proof the reader can fold or read step by step | Nothing more to write. Step lists that follow one another are the parts of one proof. A bold line that starts with "Steps" before a list is that part's title (`**Steps 5 to 9: solve it.**`); a short proof is one list with no such line. A bold line with the word "proof" before the first part titles the proof itself (`**Second proof: by Lagrange multipliers.**`); without one it is titled "Proof". Anything after the bold words on that line stays as a sentence inside the proof. The build makes the proof and each titled part foldable, open by default, and gives every step a link target such as `#theorem-2-step-4` (`#theorem-2-proof-2-step-3` in a second proof of the same statement). `assets/proof.js` adds a bar with "Step by step": the proof is then uncovered in order, one step at a time, with the next step's reason shown as a hint. |
| An optional part, folded | `<details>` and `<summary>A longer example</summary>` on their own lines, a blank line, the text, a blank line, `</details>`. Use it only for what a reader may skip. Proofs fold by themselves; do not wrap them. |
| Code from a project in this repository | A fence that names the file, the tag and the lines: ```` ```c file=src/file.c tag=minisql-01 lines=40-71 ````. The build copies those lines from the tag (`tools/code.mjs`), so the page never drifts from its code; tags never move, so the range stays true. Inside the fence, `@46 A reason.` puts a numbered marker on line 46 and the reason in a list under the block. Lines the tag adds to the tag before it (`minisql-00`) get a bar when the block also shows older lines. C and shell get a few quiet colours. |
| Other code, or a terminal | An ordinary fence; `title=Terminal` after the language puts a name above it. |
| A picture the reader can move | Put a script with the same name beside the picture: `assets/walk.svg` and `assets/walk.js`. The page loads the script, which replaces `img[data-live="walk"]` (and the paragraph it is in, so a pair of pictures is replaced together) with its own figure. The figure can animate; give it a Play button and never start it by itself. The plain picture stays as the version without JavaScript, in the side panel, and in your editor. |

### The layout of a paper reading

A paper reading has up to five sections, in this order. The last is left out when a paper has nothing for it.

1. **What it does**: the idea in a few plain sentences, then one friendly picture of it, then what was new in the paper. No formulas yet.
2. **What I think**: the author's own take, in the first person. Only the author writes this; it stays empty until they do.
3. **The method**: the setup, the objective and the algorithm. Each formula is explained once, right beside it.
4. **Why it works**: the paper's results, each with the same four parts. A named, linkable statement in a box; the **Idea** of the proof in a sentence or two; the **Proof** in full, as numbered steps with one move per step and a reason on each; and **So**, what the result means for the method. Do not shorten a proof: a step done in a sentence is a step the reader cannot check. A technical picture or animation of a result belongs with the result or in the last section, not in the opening.
5. **Problems and limitations**: what the theory promises in the ideal case (a picture or computed run of it goes here), then where training or the theory falls short, each as one short item (the problem, one formula for why, what was done about it), and a closing line on what came next. What to try in a movable picture is listed directly under it. Keep it to one section; tricks from practice go here too.

The whole proof stays in the paper. A note supplies only the definition or standard fact a step uses: the paper states the fact in a line and links to the note at that step. Lead with the shortest complete proof. A second proof is shown in full after the first, not folded, and should be complete by itself too.

The article text is whatever sits between `<!-- recovered:start -->` and `<!-- recovered:end -->`, whether it was recovered or newly written. Nothing else in the wiki file is published as text: `## Items to Recheck` stays in the wiki as your own list.

Every note ends with a **Where it is used** section. Write it in the wiki as the note's last section (`### Where it is used`): one bullet per use, starting with a link to the exact place, such as `[Generative Adversarial Nets, Theorem 2, step 4](../../papers/generative-adversarial-networks/index.md#theorem-2-step-4)`, then a line on how the note is used there. The build completes the section with a row for every published page that links to the note and that the section does not name, down to the section the link sits in, and for the pages listed under `## Used in / Applications` in the wiki that are not published yet. A note without a written section gets one made of rows only.

## The look

- **Colours** are tokens in `tokens.css`; use a token, never a raw colour. There are five tones, each a soft colour and an ink (`--color-math-soft` and `--color-math-ink`, and the same for `machine`, `language`, `reinforcement` and `generative`). The corners use `machine` (Deep Learning), `math` (Algorithms), `language` (Databases) and `generative` (LayerFS). A paper or note keeps the tone of its subject (`primary_topic`), and `tools/build.mjs` maps each subject to its corner for the breadcrumb and the "All of" link. Green is the site's accent and the colour of a note link. In plots, `--color-plot-goal` and `--color-plot-rule` are the two default curves, and on the GAN page red is the generator and blue the discriminator. In formulas only two colours are used: green `#2d6a4f` for what a step adds or changes, rust `#b2573f` for terms that cancel.
- **Tags** are small pills. The status is an outline (Draft, Formula only, and a dashed one for Planned) or solid green (Complete). The author's own tags are grey. Nothing else is a pill except the "Read first" papers, which take the topic's tone.
- **A theorem** is a green box; with its Idea, proofs and So line it sits in one bordered block. Proof steps are numbered circles on a thin rail.

- **Corners** each have their own sign, a small line icon: a network (Deep Learning), a tree (Algorithms), a database cylinder (Databases), stacked layers (LayerFS).
- **The mascot** appears once per page, never more. The nine gestures from the 3×3 illustration (`assets/zen-grid.png`) are cut into `assets/tiles/`. The main page uses the meditating one, paper pages the tea and note pages the bamboo. The corners: Deep Learning the meadow, Algorithms the flute, Databases the rest on the rock, LayerFS the hug. The small face in the header is the logo.

## Files

- `AGENTS.md`: the rules for anyone working on the site, a checklist, and the author's decisions so far.
- `index.html`, `topics/`: hand-written pages.
- `papers/`, `notes/`: built pages, with their figures.
- `styles.css`, `tokens.css`: the layout and design tokens.
- `assets/zen.js`: the Music button in the header and the music itself, which is made in the browser (a drone, slow bell notes, a singing bowl) rather than played from a file. Every page loads it. It stays silent until the button is pressed, and the choice lasts for the visit.
- `assets/peek.js`: opens a linked note in a side panel. Every published article loads it; a page with a movable picture also loads that picture's own script (see `notes/lagrange-multipliers/assets/walk.js` for the pattern, and the `.live` styles in `styles.css`; the VAE page has `hourglass.js`, one SVG with a row of buttons for its six pairs, and the GAN page has two: `duel.js`, built from HTML and small SVGs with the same blocky characters, and `run.js`, a computed plot whose two switches rerun it with another start or loss; its second plain picture, `stall.svg`, sits in the same paragraph so the script replaces both).
- `assets/proof.js`: the reading aids for proofs in steps. The build adds it to pages that have one.
- `assets/katex/`, `assets/fonts/`: math and text fonts, hosted locally with their licenses.
- `tools/build.mjs`, `tools/dev.mjs`, `tools/pages.json`: the build, the dev server, and the list of published pages.
- `tools/figures/`: the scripts that drew the notes' static pictures, one per note, named after the note. The plotted ones share `plot.py`, and the opening pictures with characters share `characters.py`. Each takes the wiki note's `assets/` folder as its argument. `python3 tools/figures/lagrange-multipliers.py ../find-peace-in-math/notes/lagrange-multipliers/assets` redraws that note's four SVGs.
- `archive/landing-v1/`: the earlier preview, kept for reference.
- `archive/hourglass-v1/`: a checkpoint of the VAE page and its opening figure, from before the shapes went through the encoder one at a time. Its README says how to go back.
- `archive/relay-v1/`: the first opening figure of the VAE page, two characters passing a note.
- `archive/thoughts-v1/`: the removed thought editor and "edit in Typora" buttons, with the build, dev server and styles as they were with them.
