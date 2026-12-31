# AGENTS.md — notebook

Quarto `.qmd` literate-science site. One source renders the website and PDFs.

## Repository map

| Path | What it is |
| ---- | ---------- |
| `index.qmd` | Landing page |
| `research/<slug>/index.qmd` | One research project per directory |
| `styles/paper.css` | Site-wide styling |
| `assets/js/` | Shared vanilla JS figure helpers (added on second use) |
| `_quarto.yml` | Quarto project config |

## Commands

- `npm run dev` — `quarto preview`
- `npm run render` — build site to `_site/`
- `npm run render:pdf` — render PDFs
- `quarto render research/<slug>/index.qmd --to pdf` — single-project PDF

Requires the Quarto CLI (`winget install Quarto.Quarto` on Windows).

## Authoring conventions

- Math is LaTeX: `$...$` inline, `$$...$$` display. Never ASCII-art math.
- Code lives in ` ```{ojs} ` cells; cells `return` a figure
  (`Plot.plot(...)` or a DOM element).
- Import Plot inside cells: `Plot = require('@observablehq/plot')`.
- Heavy/custom visualizations go in `assets/js/` as plain ES modules.
  No framework.
- Citations use `refs.bib` with `[@key]` syntax.
- Journal PDFs use the `preprint-typst` format (vendored extension in
  `_extensions/preprint/`). Pages opt in via `format: preprint-typst`.
- Download buttons are raw HTML and MUST be wrapped in
  `::: {.content-visible when-format="html"}` or they leak into the PDF.
  `format-links: false` hides Quarto's auto links; `download` only works
  over HTTP (use `npm run dev`, not `file://`).
- Figure code MUST be deterministic: seeded RNG only. No `Math.random()`,
  no `Date.now()` in rendered output.
- OJS figures cannot appear in PDF output. Projects needing PDF provide a
  static equivalent and document the mechanism in `index.qmd`.
- OJS cells reject top-level `const`/`let` — use plain assignment.
- Page copy states content, not meta-commentary: no "this site collects..."
  paragraphs, mechanism notes, or omissions sections in `.qmd` prose.

## Hard Forbidden Anti-Patterns

- **NO direct pushes or force-pushes to `main`.** Feature branch + PR only.
- **NO merge commits or rebases on `main`.** Squash-merge only.
- **NO bypassing the `main-protection` ruleset.** Fix the failure instead.
- **NO new npm/package dependencies without explicit approval.**
- **NO `any`-equivalent escape hatches** in JS helpers.
- **NO non-deterministic figure code** (`Math.random()`, `Date.now()`,
  unseeded simulations).
- **NO secrets or personal data in committed files.**
- **NO dead code or ghost files.** Every file must be referenced by the
  site render or documented as a helper.

## Git & PR rules

- Branch naming: `feat/<slug>`, `chore/<slug>`, `fix/<slug>`.
- One logical change per PR. Conventional commits.
- PR body: summary + verification (render output, PDF compile, browser check).
- Never commit directly to `main`.

## Definition of Done

1. `quarto render` completes without errors or new warnings.
2. `.qmd` changes: rendered HTML shows math (KaTeX), figures display, no
   `.ojs-error` elements.
3. Figure code changes: re-render produces identical figures.
4. PDF-affecting changes: `quarto render --to pdf` succeeds.
5. Landed via PR on a feature branch.
