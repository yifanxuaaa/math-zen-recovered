# Math Zen recovery (2026-11-23)

`~/Ephemeral-AI-Lab/math-zen` (the site) and `~/Ephemeral-AI-Lab/find-peace-in-math`
(the wiki it was built from) were deleted sometime between 2026-11-05 23:19 UTC and
2026-11-16 07:19 UTC. Neither was a git repository or pushed anywhere. There were no
Claude file-history backups and no local Time Machine snapshots.

This folder is a partial rebuild, made by replaying the five Claude Code sessions in
`~/.claude/projects/-Users-yifanxu-Ephemeral-AI-Lab-math-zen/` (Oct 12–23) inside an
offline, write-restricted sandbox. The tools and log are in `.recovery-tools/`.

## What is safe

- **Your original writing.** The wiki's 31 "recovered" pages were built from
  https://github.com/yifanxuaaa/ai-study-note at commit `cbec2c6634bbab56d94af7a3fae70121d02c1f50`.
  That repository is intact.
- **The rules for the site.** These are in `.recovery-tools/math-zen-*.md`: one simple page,
  one mascot per page, the paper and note content model, and the AGENTS.md notes.

## What came back (74 files)

- `math-zen/`: the site's code, including `index.html`, `styles.css`, `tools/build.mjs`,
  `tools/dev.mjs`, `tools/pages.json`, `assets/zen.js` (music), `assets/peek.js`,
  `assets/proof.js`, `AGENTS.md`, `README.md`, the figure scripts in `tools/figures/`,
  and two topic pages.
- `find-peace-in-math/`: the page templates, the rewritten GAN paper page, and the
  figure SVGs and scripts for the Lagrange, KL, JS, Bernoulli, VAE and GAN pages.
- `recovered-images/`: JPEG copies of images that Claude viewed, including the
  mascot sheets and the paper figures. These are lossy previews, not the originals.

Some files may be at an earlier version than the last one, because later edits that
depended on missing files could not be replayed.

## What is still missing

- The wiki's page structure: about 35 pages of frontmatter and sections. The original
  text for them is in ai-study-note.
- The rewritten VAE, Lagrange, KL, JS and Bernoulli pages. Only fragments of them are
  in the transcripts.
- The original mascot images (`zen-grid.png`, tiles) and the fonts (Fraunces and DM Sans,
  both re-downloadable).
- Built HTML pages for each paper and note. `tools/build.mjs` can regenerate them once
  the wiki exists again.

## Best remaining hope

A Time Machine destination is configured, but it was not connected on 2026-11-23.
If it holds a backup from late October or early November, it has both folders intact.

## Cause (not confirmed)

LayerFS disk cleanups ran with `--retire-idle-sessions` on 2026-11-07 and 2026-11-12.
That option retires idle agent checkouts, and math-zen was a Claude session folder with
no git. This fits the time window, but no log was found that names these folders.
