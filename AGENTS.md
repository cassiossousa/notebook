# AGENTS.md — notebook

Literate science notebook: Quarto `.qmd` documents mixing prose, LaTeX math,
and executable Observable-JS cells that render interactive figures. One
source produces both the static website and print-ready PDFs.

## Repository map

| Path | What it is |
| ---- | ---------- |
| `index.qmd` | Landing page |
| `research/<slug>/index.qmd` | One research project per directory — the unit of work |
| `styles/paper.css` | Site-wide paper-inspired styling |
| `assets/js/` | Shared vanilla JS helpers for figures (added on second use) |
| `_quarto.yml` | Quarto website/project configuration |

## Commands

- `npm run dev` — live preview (`quarto preview`)
- `npm run render` — build the site to `_site/`
- `npm run render:pdf` — render PDFs
- `quarto render research/<slug>/index.qmd --to pdf` — single-project PDF

Requires the Quarto CLI (`winget install Quarto.Quarto` on Windows, or
<https://quarto.org/docs/get-started/>).

## Authoring conventions

- Math is LaTeX: `$...$` inline, `$$...$$` display. Never ASCII-art math.
- Code lives in ` ```{ojs} ` cells; cells should `return` a figure
  (`Plot.plot(...)` from Observable Plot, or a DOM element).
- Import Observable Plot inside cells:
  `Plot = require('@observablehq/plot')` (verify the exact require path
  during first use — see M1 notes in git history if broken).
- Heavy/custom visualizations go in `assets/js/` as plain ES modules,
  imported by the cell. No framework.
- Citations use `refs.bib` with `[@key]` syntax.
- Figure code MUST be deterministic: seeded RNG only. No `Math.random()`,
  no `Date.now()` in anything that affects rendered output.
- Interactive (OJS) figures cannot appear in PDF output. When a project
  needs a PDF, provide a static equivalent (pre-rendered SVG/PNG or a
  `{python}`/`{ojs}`-free static figure path) and document the mechanism
  in the project's `index.qmd`.

## Hard Forbidden Anti-Patterns

- **NO direct pushes or force-pushes to `main`.** All changes land via
  feature branch + pull request.
- **NO merge commits or rebases on `main`.** Squash-merge only (enforced
  by repo settings; do not attempt `gh pr merge --merge` or `--rebase`).
- **NO bypassing the `main-protection` ruleset.** No admin-merge, no
  ruleset edits to unblock a PR — fix the underlying failure instead.
- **NO new npm/package dependencies without explicit approval.** Quarto
  and its built-in OJS libraries are the baseline.
- **NO `any`-equivalent escape hatches** in JS helpers (`@ts-nocheck`,
  blanket `eslint-disable`, etc.).
- **NO non-deterministic figure code** (`Math.random()`, `Date.now()`,
  unseeded simulations) — renders must be reproducible.
- **NO secrets or personal data in committed files.**
- **NO dead code or ghost files.** Every file in the repo must be
  referenced by the site render or documented as a helper.

## Git & PR rules

- Branch naming: `feat/<slug>`, `chore/<slug>`, `fix/<slug>`.
- One logical change per PR. Keep diffs small and reviewable.
- PR body: short summary + how it was verified (render output, PDF
  compile, browser check).
- Commit messages: conventional commits (`feat:`, `chore:`, `docs:`, ...).
- Never commit directly to `main`, even for "tiny" fixes.

## Definition of Done

Before considering any change done:

1. `quarto render` completes without errors or warnings introduced by
   the change.
2. For `.qmd` changes: open the rendered HTML and confirm math renders
   (KaTeX), figures display, and no `.ojs-error` elements appear.
3. If the change touches figure code: confirm deterministic output
   (re-render produces identical figures).
4. If the change affects PDF output: `quarto render --to pdf` succeeds.
5. Work landed via PR on a feature branch — never a direct push to `main`.
