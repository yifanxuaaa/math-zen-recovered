---
name: math-zen-agents-file
description: Math Zen keeps its rules, done-checklist and decision log on disk in AGENTS.md; templates for new pages live in the wiki
metadata:
  type: reference
---

Since 2026-10-14 the site folder has `AGENTS.md` (the map, ten rules, a "before you say it is done" checklist, and a dated "Decisions so far" log) and the wiki has `templates/paper.md` and `templates/note.md`. The user asked for this as a small set: they turned down a ten-file `docs/` split and approved four files (AGENTS.md, the existing README as the one how-to guide, two templates).

When the user makes or reverses a decision about the site, add a line to "Decisions so far" in `AGENTS.md` as well as to [[math-zen-content-model]]. When a writing or build convention changes, update the README and, if the skeleton changes, the templates.

Neither folder is under version control; another session's stale dev server (same folder, other port) has overwritten built pages with old output. If theorem blocks, tags or "Where it is used" vanish after a build, look for a second `node tools/dev.mjs` process before debugging the build.
