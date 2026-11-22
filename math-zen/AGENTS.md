# Math Zen: guide for agents

Math Zen (mathzen.me) is a calm site of paper readings and math notes. One person writes it, for learners who want the mathematics behind AI papers shown in full.

This file is the map and the rules. How things are done is in [README.md](README.md).

## The two folders

- `math-zen/` (this folder): the site. Plain static files, plus `tools/` that build the paper and note pages.
- `../find-peace-in-math/`: the wiki. Every paper and note is one Markdown file there, `papers/<name>/index.md` or `notes/<name>/index.md`, with its pictures in `assets/` beside it. The site's pages are built from these files.

Neither folder is under version control. Nothing you overwrite or delete can be brought back, so look before you replace, and keep a copy in `archive/` when you remove a feature.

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

## Rules

1. **Build only what was asked.** One page at a time. Do not publish more wiki pages, add page types or add features on your own.
2. **"Discuss first" means stop.** Show a sketch or a proposal in the conversation and wait for a yes before touching the site.
3. **The author's voice is the author's.** "What I think", a page's tags and its status come only from the author's own words. Never invent an opinion, a tag or a verdict.
4. **Proofs stay in the paper, in full.** Numbered steps, one move per step, a reason on each. Never shorten a derivation into a sentence and never move a proof into a note. A note supplies only the definition or fact a step uses, linked at that step.
5. **Full is not long.** Choose the simplest formulation and lead with the shortest complete proof. When a part "looks weird", compact it before adding to it.
6. **Write for learners with mathematical maturity.** Define the object formally, put the central formula at the centre, explain why it works, and show it with a picture. Assume the prerequisites; do not explain them inside the page.
7. **The opening of a paper is intuitive.** Plain sentences and one friendly picture, no formulas. Technical pictures go with the result they show or in the last section.
8. **One mascot gesture per page.** The small face in the header is the only exception. Topics use their own signs.
9. **Pictures never start by themselves.** A movable picture has a Play button, and a plain picture with the same name stays as the version without JavaScript.
10. **Keep the notes true.** When a paper's theorem or steps change, check the "Where it is used" section of every note it links to.

## Before you say it is done

- `node tools/build.mjs` reports no warning, and the page has no formula that failed to render.
- No link on the page points at an anchor that does not exist.
- The page reads at phone width without scrolling sideways (a long formula inside a proof step may scroll inside its step).
- Theorem blocks, proofs and movable pictures are still there after the build. If they vanish, another dev server is running an old build.
- The README says what you changed, if you changed how something is written or built.
- You looked at the result in the browser, not only at the build output.

## Decisions so far

Newest first. Each is something the author chose or turned down.

**14 October 2026**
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
