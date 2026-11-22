# Math Zen recovery (2026-11-23)

`~/Ephemeral-AI-Lab/math-zen` (the site) and `~/Ephemeral-AI-Lab/find-peace-in-math`
(the wiki it was built from) were deleted sometime between 2026-11-05 23:19 UTC and
2026-11-16 07:19 UTC. Neither was a git repository or pushed anywhere. There were no
Claude file-history backups and no local Time Machine snapshots.

This folder is a rebuild, made in two passes inside a write-restricted sandbox
(tools and logs in `.recovery-tools/`):

1. **Codex** (`~/.codex/sessions/2026/10/12/`): the session that built the wiki from
   ai-study-note with its recovery script, and created the first site (`index.html`,
   `tokens.css`, favicon, fonts, mascot grid).
2. **Claude Code** (`~/.claude/projects/-Users-yifanxu-Ephemeral-AI-Lab-math-zen/`,
   Oct 12–23): the redesign, the rewritten papers and notes, figures and music.

## Result

- The wiki: 12 papers, 24 notes, 6 topics, 3 reading series, templates and the archived
  original ai-study-note files (110 MB, the original was 112.6 MB).
- The site: the full design and the 7 published pages, rebuilt with
  `node tools/build.mjs` (17 MB, the original was 17.4 MB).
- The mascot tiles are cut from a 1012 px preview of the 3×3 grid, so they are softer than
  the originals. The original image (pasted from the clipboard into Codex) is gone.
- 69 of about 480 replayed steps failed (see `.recovery-tools/replay2.log`). Some are
  read-only checks. Others are real edits that could not be replayed, mostly to the GAN
  page and `tools/build.mjs` on 13 October, so parts of those may be an earlier version.

Original writing: https://github.com/yifanxuaaa/ai-study-note at commit
`cbec2c6634bbab56d94af7a3fae70121d02c1f50`, intact.
