#!/usr/bin/env node
// Scaffolds a research project: projects/<slug>/ with index.qmd, refs.bib,
// and a figures/ dir, plus a navbar entry in _quarto.yml.
// Usage: node scripts/new-project.mjs <slug> "Title"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [slug, ...titleParts] = process.argv.slice(2);
const title = titleParts.join(' ');

if (!slug || !title) {
  console.error('usage: node scripts/new-project.mjs <slug> "Title"');
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error('slug must be lowercase kebab-case (e.g. brownian-motion)');
  process.exit(1);
}

const dir = path.join(repoRoot, 'projects', slug);
if (existsSync(dir)) {
  console.error(`projects/${slug} already exists`);
  process.exit(1);
}

const qmd = `---
title: "${title}"
bibliography: refs.bib
bibliographystyle: ieee
format:
  html:
    toc: false
    csl: https://raw.githubusercontent.com/citation-style-language/styles/master/ieee.csl
  preprint-typst:
    keep-typ: true
format-links: false
filters: [../../filters/conditional-refs.lua]
---

::: {.content-visible when-format="html"}

<a class="pdf-button" href="index.pdf" target="_blank" rel="noopener">
  <i class="bi bi-file-pdf"></i> Journal PDF
</a>

:::

Prose goes here. Cite sources with [@key] syntax, e.g. [@example2024].

::: {.content-visible when-format="html"}

## References

:::

::: {#refs}
:::
`;

const refsBib = `@book{example2024,
  author    = {Author, A.},
  title     = {Title},
  publisher = {Publisher},
  year      = {2024}
}
`;

mkdirSync(path.join(dir, 'figures'), { recursive: true });
writeFileSync(path.join(dir, 'refs.bib'), refsBib);
writeFileSync(path.join(dir, 'index.qmd'), qmd);

const quartoYmlPath = path.join(repoRoot, '_quarto.yml');
const quartoYml = readFileSync(quartoYmlPath, 'utf8');
const navEntry = `      - href: projects/${slug}/index.qmd\n        text: ${title}\n`;
if (!quartoYml.includes('page-footer:')) {
  console.error('_quarto.yml: page-footer anchor not found; add the navbar entry manually');
} else {
  writeFileSync(quartoYmlPath, quartoYml.replace('  page-footer:', `${navEntry}  page-footer:`));
}

console.log(`created projects/${slug}/ and added navbar entry`);
console.log(`next: edit projects/${slug}/index.qmd and refs.bib, then npm run render`);
