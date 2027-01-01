# notebook

Literate science site built with Quarto. Each project under `projects/`
renders both an HTML page and a journal-style PDF from a single `.qmd`.

## Commands

- `npm run dev` — render + preview locally
- `npm run render` — build the site to `_site/`
- `npm run test` — unit specs + coverage floor (c8, 50%)
- `npm run test:pdf` — PDF contract specs (citations, references, links)
- `npm run lint` — ESLint
- `npm run figures` — regenerate committed figure SVGs

Requires the Quarto CLI and Node.js.

## Adding a research project

```bash
npm run new:project -- my-topic "My topic title"
```

This scaffolds `projects/my-topic/` (`index.qmd`, `refs.bib`, `figures/`)
and adds the navbar entry. Then:

1. Write prose and `[@citekey]` citations in `index.qmd`; add entries to
   `refs.bib`.
2. Put deterministic figure code in `figures/*.mjs` (default export
   returns a Plot figure); `npm run render` regenerates the SVGs via the
   `predev`/`prerender` hooks.
3. `npm run render` — the page emits HTML plus a "Journal PDF" button
   that opens `index.pdf`.

The PDF uses the `preprint-typst` format (vendored in `_extensions/`)
with IEEE numeric references; `keep-typ: true` is required for
`npm run test:pdf`.

## Conventions

See `AGENTS.md` for authoring rules (deterministic figures, math syntax,
format-conditional content) and forbidden patterns.
