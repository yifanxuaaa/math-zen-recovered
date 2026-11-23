# Math Zen: guide for agents

Math Zen (mathzen.me) is a calm site of paper readings and notes in four corners: Deep Learning, Algorithms & Data Structures, Databases, and LayerFS. One person writes it, for learners who want the ideas behind AI, algorithms and systems shown in full, with the math where it matters. It is no longer a math-only site.

This file is the map and the rules. How things are done is in [README.md](README.md).

## The two folders

- `math-zen/` (this folder): the site. Plain static files, plus `tools/` that build the paper and note pages.
- `../find-peace-in-math/`: the wiki. Every paper and note is one Markdown file there, `papers/<name>/index.md` or `notes/<name>/index.md`, with its pictures in `assets/` beside it. The site's pages are built from these files.

Both folders are in the private git repository yifanxuaaa/math-zen-recovered (this checkout is `~/Ephemeral-AI-Lab/math-zen-recovered`). Commit and push after each piece of work: the original folders had no version control and were lost. Still keep a copy in `archive/` when you remove a feature.

## Commands

```sh
npm --prefix tools install      # once
node tools/dev.mjs              # serve at http://127.0.0.1:8765/, rebuild on a wiki save
node tools/build.mjs            # rebuild without the server
python3 tools/figures/<page>.py ../find-peace-in-math/<kind>/<page>/assets   # redraw a page's static pictures
```

Restart dev mode after any change in `tools/`: a running server keeps the build it started with and will overwrite pages with stale output. Only one dev server should run on this folder at a time, for the same reason.

## Where to look

| You need | Look at |
| --- | --- |
| How to write something in a wiki page (links, theorem box, proof steps, pictures, tags) | README, "Writing an article in the wiki" |
| The sections of a paper reading | README, "The layout of a paper reading" |
| A blank page to start from | `../find-peace-in-math/templates/paper.md` and `templates/note.md` |
| A finished page to learn the register from | the GAN paper (`papers/generative-adversarial-networks`) and the Lagrange multipliers note (`notes/lagrange-multipliers`) |
| Colours, tags, the mascot | README, "The look" |
| What each file is | README, "Files" |
| Building a SQLite: the minisql code, its tests and how a lesson is written | `../minisql/AGENTS.md` |

## Rules

1. **Build only what was asked.** One page at a time. Do not publish more wiki pages, add page types or add features on your own.
2. **"Discuss first" means stop.** Show a sketch or a proposal in the conversation and wait for a yes before touching the site.
3. **The author's voice is the author's.** "What I think", a page's tags and its status come only from the author's own words. Never invent an opinion, a tag or a verdict.
4. **Proofs stay in the paper, in full.** In the Deep Learning corner and the P vs NP chapter (the Databases and LayerFS corners follow rule 11, the other Algorithms chapters rule 12). Numbered steps, one move per step, a reason on each. Never shorten a derivation into a sentence and never move a paper's proof into a note. A note supplies the definition or fact a step uses, linked at that step, and may prove that fact in its own way (rule 6).
5. **Full is not long.** Choose the simplest formulation and lead with the shortest complete proof. When a part "looks weird", compact it before adding to it.
6. **A note teaches; it is intuitive first.** Lead with the idea and a picture the reader can see it in, then the precise statement. A proof is welcome when it reads as an argument you can see: few steps, each one tied to the picture, not every epsilon. Each note picks the structure that suits its idea; there is no fixed outline beyond "Where it is used" at the end. Good visualization comes first, and an animation is worth making wherever motion is the idea (an iteration, a path, a change of shape). Cut what the reader does not need to get the idea. Assume the prerequisites and link them; do not explain them inside the page.
7. **The opening of a paper is intuitive.** Plain sentences and one friendly picture, no formulas. Technical pictures go with the result they show or in the last section.
8. **One mascot gesture per page.** The small face in the header is the only exception. Topics use their own signs.
9. **Pictures never start by themselves.** A movable picture has a Play button, and a plain picture with the same name stays as the version without JavaScript.
10. **Keep the notes true.** When a paper's theorem or steps change, check the "Where it is used" section of every note it links to.
11. **In the Databases and LayerFS corners, cost replaces proof.** Pages there, notes and paper readings alike, have no proofs: state a result, cite where it is proved, and give the reason it holds in a sentence or two at most. Instead, every page has a **Cost** section:
    - **Time and space complexity** of each operation the page describes, in big-O over named sizes (for example n bytes of input, N stored objects, w window bytes, d chain depth), with the case (worst, expected, amortized) said.
    - **CPU and memory (RAM) use** wherever the page runs, measures or describes running code: measured, not estimated, with the machine, tool and input size named, and peak RAM as well as time.
    - What dominates in practice when it is not the CPU (disk reads, fsync, network), in a sentence.

    A LayerFS page shows LayerFS itself: a movable picture built from its real structures and constants comes first, each general idea links its Algorithms note instead of being explained again, and numbers about LayerFS come from its own tests, benchmarks and issues at a named commit, with their labels kept (a wall time the LayerFS docs mark as a diagnostic is never quoted as a speed claim).
12. **Data structures and algorithms are shown, not proved.** In the Algorithms corner (every chapter except P vs NP), pages have no formal proofs: state a result, cite where it is proved, and give the reason in a sentence or two, best pointed at a picture. The weight goes to:
    - **Visualization:** a movable picture of the structure or algorithm at work (an insert, a split, a search, a match), plus static figures.
    - **A table of time and space complexity** for each operation, in big-O over named sizes, with the case (worst, expected, amortized) said, and a comparison with the alternatives where that helps.

## Before you say it is done

- `node tools/build.mjs` reports no warning, and the page has no formula that failed to render.
- No link on the page points at an anchor that does not exist.
- The page reads at phone width without scrolling sideways (a long formula inside a proof step may scroll inside its step).
- Theorem blocks, proofs and movable pictures are still there after the build. If they vanish, another dev server is running an old build.
- The README says what you changed, if you changed how something is written or built.
- You looked at the result in the browser, not only at the build output.
- In the Algorithms corner outside P vs NP: no formal proof, at least one movable picture, and a complexity table.
- In the Databases and LayerFS corners: the page has no proof, and its Cost section gives time and space complexity, plus measured CPU and RAM wherever code runs.

## Decisions so far

Newest first. Each is something the author chose or turned down.

**23 November 2026**
- The LayerFS Overlay part has six chapters, read in order, each saying "n of 6" under one shared map (`tools/figures/layerfs-overlay-map.py`): Why LayerFS Has Its Own Overlay (how it compares with overlayfs, and why LayerFS needed its own), then The Workspace View, Names Without Copy-Up, Bytes in the Overlay, Capture, and Commit, Merge and Install. The author wants the first chapter to answer the comparison and the reason, and chapters 2 to 6 centred on the design: data structure, then algorithm (a movable picture), then a Cost section whose complexity analysis is "important": each row has an overlayfs column where overlayfs has the operation and a derivation of one to three sentences under the table (rule 11 still forbids proofs), and tables are allowed for complexity while measured comparisons stay bars. The parts keep plain names (Kernel, Base, Notebook, Lookup, Writer, Sealer, Publisher, Installer), but the backbone is the design, not a cast. The reference is LayerFS 2.0 (`layerfs_v2_0_0`, commit `8676948f10`); the pages describe the current design only, with no bugs, review findings or issue numbers. Colours: Base muted on surface, live page orange, sealed page blue, shared or reused green, overlayfs and contrasts red, the active part in the Overlay tone (`language`). The subject is `layerfs-overlay`.
- Proximal Policy Optimization is TRPO's lighter successor: no proof boxes, since the paper has no theorem; "Why it works" is one short argument with a case table (the clipped objective is never more optimistic than TRPO's surrogate, and stops pushing past the clip) and says what is lost. The opening reuses the cliff world, the Walker and the Mapmaker: practising on the same ten walks without a leash crashes, with the leash (the clip) the score rises, with the seed and how often each happens across 100 seeds said on the page. The PPO figures run plain full-batch gradient steps instead of Adam on minibatches, and say so. A new note, Policy Gradients and Advantage Estimation, supplies the policy gradient, baselines, TD residuals and GAE; on the PPO page the reward is R_t because r_t is the ratio.
- Trust Region Policy Optimization is read as one argument. "Why it works" opens with a movable map of the chain (performance difference, surrogate, coupling, Theorem 1, Pinsker, minorize–maximize), and each statement has an Idea, a picture and its full proof. The opening, with no formulas, puts the Walker (the policy) and the Mapmaker (the advantage estimate) on a cliff gridworld (4×12, γ = 0.95, computed exactly) where a bold update crashes and a careful one inside the trust region improves; the same world is used by the Markov Decision Processes note and the computed run. Its foundations are four new notes, Markov Decision Processes, Total Variation and Pinsker, Fisher Information and Natural Gradient, with one notation across all five pages (π̃ the new policy, η the return, α a learning rate in the notes, F the Fisher matrix, the author's A).
- LayerFS pages teach the system as components working together. The first drafts read as spec sheets (a checklist animation, internal names, issue numbers and source labels inline) and were "not intuitive enough". Each page opens with an everyday scenario; the parts of LayerFS are characters with plain names and one-line jobs, the same on every page (File tree, Chunker, Namer, Index, Base finder, Encoder, Packs, Reader), and the LayerFS term appears once as an aside; the main movable picture shows the components as stations and the messages between them, saying who asked whom, what and why; one shared system map (`tools/figures/layerfs-storage-map.py`) highlights each page's part; comparisons are bars, not tables; commits, issues and source labels go in a "Where the numbers come from" section at the end.
- The three LayerFS storage pages are read in order: CAS, CDC and Delta Encoding Together (the overview, all eight parts at work), then Files as Ropes and Trees, then Canonical Identity; each says "n of 3" under its map. They share one colour language: green = names and reuse (already stored, costs 0 B); orange = compression (a record stored compressed on its own); blue = changes (a record stored against a base); solid means bytes stored and pale hatching means bytes a mechanism saved; amber = the active part or this page's parts; grey = untouched; red = the contrast or the fault (fixed-size cuts, a page over its limit, a check that fails); a solid ink outline is a read and a dashed one the part being spoken to. A piece's own tint comes from its bytes and stays in the violet-to-magenta range, so it never looks like one of those meanings. A name reaches the Index when the save is published, at its end, never as each record lands. The overview has two animations on one set of six real saves of this site's notes (`tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py` and `-lenses.py`): "The storage machine" first, the whole line working on each save, chosen from three competing prototypes after the station-and-bubble version was "so hard to watch"; then "Three lenses", the same saves replayed with one mechanism added at a time, under "Which part catches which change". Both must agree to the byte.
- "In LayerFS" pages follow rule 11 the way Algorithms pages follow rule 12: a picture of the LayerFS mechanism first, foundations by link, light reasons, and numbers from LayerFS's own measurements at a named commit. Each page is written, then read by a fresh reviewer, then revised before it is committed. Compression (LZ77 and entropy coding) joins the Strings and Differences chapter as a Planned row, because LayerFS stores some objects compressed.
- Algorithm and data-structure notes need no mathematical proofs: each is taught with pictures, animated with a Play button wherever that helps, and a table of space and time complexity (operation, time, space, case). This replaces "with full proofs" for them; Databases and LayerFS pages cite these notes. New Algorithms chapters for what the database lessons stand on: Foundations (numbers in bytes, floating point, variable-length codes, binary search, big-O and cost), Memory and Disk (the external-memory model, caching and page replacement, free lists and fragmentation, checksums) and Parsing.
- Building a SQLite lessons are for programmers who are not database experts: start from a question and a picture, explain each term in plain words, prefer animations to arguments, and link to the Algorithms notes instead of explaining their foundations. Cost is a table, `Operation · case | Page reads | Page writes | CPU time | RAM` (plus fsync in Lessons 14 to 16), a sentence under it on what dominates, then the measured table `Workload | minisql: time, peak RAM | sqlite3: time, peak RAM | reads predicted → measured`, naming the machine, OS, compiler, sqlite3 version and tag. Measurements live in Cost; Checks keeps the tests. Symbols across the chapter: N rows, M pages in the file, P page size, U usable bytes, r rows per leaf, f fan-out, h height (pages on a root-to-leaf path), B cached pages, D pages a transaction changes; RAM is counted in bytes, so O(h·P), not O(h).
- Machine learning pages, by kind: Softmax and Cross-Entropy keeps one short derivation (the gradient p − y); the Training series (Small Batches and Large Batches, Momentum, Adaptive Learning Rates, the Adam paper) has no proof boxes except Adam's bias correction, and runs every method on one shared landscape, the long valley f = ½(x² + 25y²) from (−4, 1), one colour per optimizer; Sigmoid, Tanh and ReLU are one page, "Activation Functions", compared side by side. Each has comparison tables computed by its figure script. Turned down: three separate activation pages.
- Notes are educational and intuitive (rule 6). The notes written earlier that day read as "confusing and too much": the author wants the idea and a picture first, proofs in an intuitive way rather than exhaustive, a structure chosen per page rather than one outline for all, and good visualizations and animations, reviewed and improved by subagents. This replaces "Notes: formal definition first" of 14 October.
- A Building a SQLite lesson has six sections: Goal, The idea, The code, Cost, How SQLite does it, Checks. Code blocks come from the tagged minisql code (`minisql-NN`), never pasted: the lines a lesson adds are marked with a bar, numbered notes give the reason for each step, the file and tag head the block, and C is coloured by the build with no new dependency. Movable pictures replay real minisql traces and start only on Play. Cost is counted in page reads and writes (N rows, P page size, U usable bytes, f branching factor, h height, B cached pages), with real numbers beside the O(·), and Checks compares the predicted page reads with the measured ones. The build and CSS support for code blocks comes with Lesson 1.
- Data structures and algorithms need no proofs, but visualization and a table of time and space complexity (rule 12); only the P vs NP chapter keeps its proofs.
- General algorithms and data structures live in the Algorithms corner, and LayerFS and Databases pages link to them for the general idea. Five new chapters there: Hashing (hash tables, cryptographic hashes and the birthday bound, rolling hashes), Trees and DAGs (B-trees, Merkle trees, tries, ropes, lowest common ancestors), Strings and Differences (string matching, edit distance, Myers diff, delta compression, three-way merge), Persistent Data Structures (moved from LayerFS History, with the 1989 paper) and Randomized and Probabilistic Tools (geometric waiting times, Bloom filters). Systems ideas (compare-and-swap, write-ahead logging, union mounts, FUSE) stay in LayerFS.
- Databases and LayerFS pages have no proofs. They state results with a citation and a short reason, and every page has a Cost section: time and space complexity, plus measured CPU and RAM use where code runs (rule 11). Proofs stay in the Deep Learning and Algorithms corners and their paper readings.
- The Databases corner starts with a chapter, "Building a SQLite": lessons that build a small SQLite in C, reading and writing real SQLite files and checked against the `sqlite3` tool. Five parts: reading a database file, queries, writing, keeping data safe, going further. All 18 rows start as Planned; "Deleting Rows and Merging Pages" was added after "Splitting Pages" so the chapter covers UPDATE and DELETE. C was chosen for a small disk footprint, easy running (no installs on macOS) and speed. Turned down: Rust (large toolchain and build folders), Go (an extra install), Python (hides the bytes).
- The LayerFS corner is organized by the parts of LayerFS, not by ideas: Storage (content, packs, persistence), History, Overlay, FUSE, Workspaces. Turned down: chapters by a write's path (naming, splitting, shrinking, layering, durability, cleanup). Each part holds general notes, "in LayerFS" pages written from the LayerFS docs, and classic papers. All 38 rows start as Planned.
- The Deep Learning page opens with the five subject cards from the old main page; each card jumps to its section.
- The site is no longer math only. Four corners on the main page, two by two: Deep Learning (everything that existed: math & statistics, machine learning, neural networks, language models, reinforcement learning, generative models), Algorithms & Data Structures, Databases, LayerFS. Turned down: eight separate topic tiles.
- The name Math Zen and mathzen.me stay. The hero now reads "Find your calm. Follow the idea."
- The three new corners start as placeholder pages with a "Still to write" list. No pages are written for them until the author picks the first one.
- The wiki keeps its six subject folders; a subject belongs to a corner through `CORNERS`/`TOPICS` in `tools/build.mjs`. The old Math & Statistics and Generative Models topic pages are in `archive/topics-v1/`.
- Both folders were deleted between 5 and 16 November and rebuilt from the Codex and Claude session logs; they now live in the private repository yifanxuaaa/math-zen-recovered. See `../RECOVERY.md`.

**14 October 2026**
- Opening figure of the VAE page: the network as an hourglass (encoder, bottleneck, decoder), with the bottleneck drawn as a map around the standard normal distribution, and triangles, rectangles and circles going in as six pairs that come out combined (same kind, different kinds, in turn), and last all three together. The encoder and decoder characters have different colours. The shapes of a case go through the encoder one after the other, because an encoder takes one picture at a time, and the spot in the middle is said to be taken by hand (the version before this is in `archive/hourglass-v1/`). The three coloured regions follow the author's own β-VAE sketches. Turned down: two characters passing a note (kept in `archive/relay-v1/`). An opening may show the architecture when that is the author's mental model; the characters then stand inside it.
- Auto-Encoding Variational Bayes rewritten in the paper layout. There was no recap from the author for this paper, and they asked for "What I think" to be made up: its first and third paragraphs are not the author's words yet. Its middle paragraph is their own notebook text.
- Status tags: Planned, Draft, Complete, and "Formula only" for a note that is just its formula. Set by the author.
- A page's tags are the author's own words (GAN: Adversarial, Minimax game, Deep fake). Turned down: tags worked out by the build (Proofs, Interactive, Code) and an invented vocabulary of verdicts (God-tier, Relic and so on).
- Removed: the "Still to recheck" box, the thought editor and "edit in Typora" buttons on headings, and the "Notebook entry" link under titles. The recheck list stays in the wiki file only.
- Every note ends with "Where it is used": written bullets that link to the exact place, completed by the build.
- Paper layout, five sections: What it does, What I think, The method, Why it works, Problems and limitations. "In practice" and "Limits and what came next" were merged into the last one, and the computed training run moved there as the ideal case.
- A theorem with its Idea, proofs and "So" is one bounded block. Proofs fold, stay open by default, and can be read step by step as one ordered spoiler. Turned down: uncovering each block independently.
- GAN Theorem 2: the short JS proof first, the Lagrangian proof second with one multiplier. Turned down as "overly complex": the 23-step version with two multipliers.
- Opening figure of a paper: friendly characters (Red Claude and Blue Claude for the GAN game). Turned down: a boxes-and-wires diagram.
- Notes: formal definition first, then why the central formula works, shown with diagrams. Turned down: a story-first draft in everyday words, and explaining prerequisites inside the note.

**12 October 2026**
- One simple main page with five topics. Turned down: a generated 45-page site.
- Two page types only, paper and note. Turned down: a separate theorem type.
- A topic page is one vertical list grouped by subject. "Read first" names papers, never notes.
- Notes are linked inside the text where they are used and open in a side panel. Papers open as pages.
- Pages are generated from the wiki Markdown by `tools/build.mjs`, and only the pages listed in `tools/pages.json` are published.
