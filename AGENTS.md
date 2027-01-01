# AGENTS.md — notebook

Quarto `.qmd` literate-science site. One source renders the website and PDFs.

## Repository map

| Path | What it is |
| ---- | ---------- |
| `index.qmd` | Landing page |
| `projects/<slug>/index.qmd` | One research project per directory |
| `projects/<slug>/figures/*.mjs` | Figure modules — default-export a `Plot.plot(...)` figure |
| `projects/<slug>/figures/*.svg` | Generated figure output (committed) |
| `scripts/render-figures.mjs` | Renders all figure modules to SVG via Node + jsdom |
| `filters/conditional-refs.lua` | Strips the References section when a page has no citations |
| `scripts/test-conditional-refs.sh` | Pandoc-level tests for the filter (bash, no JS) |
| `styles/paper.css` | Site-wide styling |
| `assets/js/` | Shared vanilla JS figure helpers (added on second use) |
| `_quarto.yml` | Quarto project config |

## Commands

- `npm run figures` — regenerate all figure SVGs
- `npm test` — unit tests (`node --test`) + c8 coverage gate (≥50%
  lines/functions/branches on `.mjs` sources)
- `npm run lint` — ESLint flat config (`eslint.config.mjs`) with
  `@cassioss/eslint-plugin` recommended rules
- `npm run dev` — live preview (`quarto preview`, regenerates figures first)
- `npm run render` — build site to `_site/` (regenerates figures first)
- `npm run render:pdf` — render PDFs (regenerates figures first)
- `npm run test:pdf` — PDF contract tests (`scripts/pdf-contract.pdf-spec.mjs`):
  discovers every `projects/*/index.qmd` using `preprint-typst`, renders
  it, probes the generated `index.typ` via `typst query`, parses the
  PDF's internal link annotations, and asserts citations, the
  References heading, figure embeds, and bidirectional cite<->ref
  links. Needs `quarto` + `typst` on PATH (or `QUARTO`/`TYPST` env
  vars). Kept out of `npm test` because it needs the toolchain; CI
  runs it after `quarto render`.
- `npm run new:project -- <slug> "Title"` — scaffolds
  `projects/<slug>/` (index.qmd + refs.bib + figures/) and adds the
  navbar entry. New projects need only `index.qmd` + `refs.bib`;
  bibliography style and backlink wiring are already in the template.
- `quarto render projects/<slug>/index.qmd --to pdf` — single-project PDF
  (run `npm run figures` first if figure sources changed)
- `bash scripts/test-conditional-refs.sh` — Lua filter tests (needs
  `pandoc` or `quarto` on PATH)

Requires the Quarto CLI (`winget install Quarto.Quarto` on Windows) and
`npm ci` for figure rendering (`@observablehq/plot` + `jsdom`).

## Authoring conventions

- Math is LaTeX: `$...$` inline, `$$...$$` display. Never ASCII-art math.
- Figures are `.mjs` modules in `projects/<slug>/figures/` whose default
  export returns a `Plot.plot(...)` figure (Observable Plot). Embed the
  generated SVG in `index.qmd` with `![](figures/<name>.svg)` inside a
  `::: {#fig-...}` div — the same SVG appears in HTML and PDF.
- Helper modules (shared sim/RNG code) export named functions only; the
  renderer skips files without a default export.
- After editing a figure module run `npm run figures` and commit the SVG.
  CI fails if committed SVGs are stale (`git diff --exit-code` gate).
- Tests are `*.spec.mjs` files beside their sources, run by `node --test`
  via `npm test`. Specs must not live in `figures/` without the `.spec`
  suffix — the figure renderer only skips `*.spec.mjs`/`*.test.mjs`.
- ` ```{ojs} ` cells are reserved for genuinely interactive HTML-only
  extras; anything that must appear in the PDF must be a figure module.
- Heavy/custom visualizations go in `assets/js/` as plain ES modules.
  No framework.
- Citations use `refs.bib` with `[@key]` syntax. Project `index.qmd` files
  must keep `filters: [../../filters/conditional-refs.lua]` — it removes
  the `## References` heading, `#refs` div, and bibliography metadata on
  uncited pages (a `nocite` still counts as cited). The scaffolded
  `## References` heading lives inside the `content-visible` HTML-only
  div; the filter handles arbitrary wrapper depth.
- Journal PDFs use the `preprint-typst` format (vendored extension in
  `_extensions/preprint/`). Pages opt in via `format: preprint-typst`
  with `keep-typ: true` (required by the PDF contract spec).
- Bibliography style is IEEE numeric: `bibliographystyle: ieee` feeds
  the Typst PDF (hayagriva builtin, no file needed) and
  `format: html: csl: <url>` feeds citeproc for HTML (pandoc fetches
  remote CSL, so no file is vendored). Do not set `csl:` at document
  level — Typst would try to resolve it inside its sandbox and fail.
- With a numeric style, Typst links each `[n]` entry label back to the
  citation natively, and `assets/references-backlinks.mjs` (loaded via
  `assets/references-backlinks.html` in `_quarto.yml`
  `include-after-body`) makes the HTML `[n]` label link back too. Keep
  the numeric style — the PDF contract spec asserts backlinks exist.
- Download buttons are raw HTML and MUST be wrapped in
  `::: {.content-visible when-format="html"}` or they leak into the PDF.
  `format-links: false` hides Quarto's auto links.
- Figure code MUST be deterministic: seeded RNG only. No `Math.random()`,
  no `Date.now()` in rendered output.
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
2. `.qmd` changes: rendered HTML shows math (KaTeX), figures display,
   no `.ojs-error` elements.
3. Figure code changes: re-render produces identical figures.
4. PDF-affecting changes: `quarto render --to pdf` succeeds.
5. Landed via PR on a feature branch.
