import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectsDir = path.join(repoRoot, 'projects');
const siteDir = path.join(repoRoot, '_site');

const onWindows = process.platform === 'win32';

function resolveOnPath(name) {
  const dirs = (process.env.PATH || '').split(path.delimiter);
  const candidates = onWindows ? [`${name}.exe`, `${name}.cmd`, name] : [name];
  for (const dir of dirs) {
    for (const candidate of candidates) {
      const full = path.join(dir, candidate);
      if (existsSync(full)) return full;
    }
  }
  return null;
}

const quarto =
  process.env.QUARTO ||
  resolveOnPath('quarto') ||
  (onWindows ? 'C:\\Program Files\\Quarto\\bin\\quarto.exe' : null);
const typst =
  process.env.TYPST ||
  resolveOnPath('typst') ||
  (onWindows ? 'C:\\Program Files\\Quarto\\bin\\tools\\x86_64\\typst.exe' : null);

function run(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: repoRoot, encoding: 'utf8' });
  assert.equal(
    result.status,
    0,
    `${cmd} ${args.join(' ')} failed:\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout;
}

// Appends a context block that dumps the document model as
// <pdf-contract-results> metadata, then queries it back as JSON.
const PROBE = `
#context {
  let cites = query(cite)
  let headings = query(heading)
  let images = query(image)
  let refsHeads = headings.filter(h => h.body == [References])
  [#metadata((
    cite-keys: cites.map(c => str(c.key)),
    cite-pages: cites.map(c => c.location().page()),
    refs-page: if refsHeads.len() > 0 { refsHeads.first().location().page() } else { none },
    references-headings: refsHeads.len(),
    images: images.len(),
  )) <pdf-contract-results>]
}
`;

// Extracts internal (/Dest) link annotations as {from, to} page indexes
// (0-based, in reading order) by resolving each destination's page object.
function parsePdfLinks(pdfPath) {
  const src = readFileSync(pdfPath, 'latin1');
  const marks = [];
  const objRe = /(\d+)\s+0\s+obj\b/g;
  let m;
  while ((m = objRe.exec(src))) marks.push({ num: Number(m[1]), start: m.index });
  const objs = new Map();
  for (let i = 0; i < marks.length; i++) {
    const end = i + 1 < marks.length ? marks[i + 1].start : src.length;
    objs.set(marks[i].num, src.slice(marks[i].start, end));
  }

  let pageObjs = null;
  for (const body of objs.values()) {
    if (/\/Type\s*\/Pages\b/.test(body)) {
      const kids = body.match(/\/Kids\s*\[([^\]]*)\]/);
      if (kids) {
        pageObjs = [...kids[1].matchAll(/(\d+)\s+0\s+R/g)].map((x) => Number(x[1]));
        break;
      }
    }
  }
  if (!pageObjs) {
    pageObjs = [...objs.entries()]
      .filter(([, body]) => /\/Type\s*\/Page\b/.test(body) && !/\/Type\s*\/Pages\b/.test(body))
      .map(([num]) => num);
  }
  const pageIndex = new Map(pageObjs.map((num, i) => [num, i]));

  const links = [];
  for (const pobj of pageObjs) {
    const ann = (objs.get(pobj) || '').match(/\/Annots\s*\[([^\]]*)\]/);
    if (!ann) continue;
    for (const am of ann[1].matchAll(/(\d+)\s+0\s+R/g)) {
      const abody = objs.get(Number(am[1])) || '';
      if (!/\/Subtype\s*\/Link\b/.test(abody) || /\/S\s*\/URI/.test(abody)) continue;
      const dref = abody.match(/\/Dest\s+(\d+)\s+0\s+R/);
      if (!dref) continue;
      const dpage = (objs.get(Number(dref[1])) || '').match(/(\d+)\s+0\s+R/);
      const to = dpage && pageIndex.get(Number(dpage[1]));
      if (to !== undefined && to !== null && to !== false) {
        links.push({ from: pageIndex.get(pobj), to });
      }
    }
  }
  return links;
}

const projects = readdirSync(projectsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const qmd = path.join(projectsDir, d.name, 'index.qmd');
    return existsSync(qmd) && readFileSync(qmd, 'utf8').includes('preprint-typst')
      ? { slug: d.name, qmd, dir: path.join(projectsDir, d.name) }
      : null;
  })
  .filter(Boolean);

test('at least one preprint-typst project exists', () => {
  assert.ok(projects.length > 0, 'no projects/*/index.qmd uses preprint-typst');
});

for (const { slug, qmd, dir } of projects) {
  test(`${slug}: pdf contract`, () => {
    assert.ok(quarto, 'quarto CLI not found (set QUARTO or add to PATH)');
    assert.ok(typst, 'typst CLI not found (set TYPST or add to PATH)');

    run(quarto, ['render', qmd, '--to', 'preprint-typst']);

    const typFile = path.join(dir, 'index.typ');
    const testTypFile = path.join(dir, 'index.test.typ');
    assert.ok(existsSync(typFile), 'quarto render did not produce index.typ (keep-typ: true required)');

    let results;
    writeFileSync(testTypFile, readFileSync(typFile, 'utf8') + PROBE);
    try {
      const stdout = run(typst, [
        'query',
        '--root',
        dir,
        testTypFile,
        '<pdf-contract-results>',
      ]);
      const parsed = JSON.parse(stdout);
      assert.ok(parsed.length > 0, 'typst query returned no <pdf-contract-results>');
      results = parsed[0].value;
    } finally {
      rmSync(testTypFile, { force: true });
    }

    const qmdSrc = readFileSync(qmd, 'utf8');
    const imageEmbeds = (qmdSrc.match(/!\[[^\]]*\]\([^)\s]+/g) || []).length;
    assert.equal(results.images, imageEmbeds, 'embedded figure count mismatch');

    const pdfPath = path.join(siteDir, 'projects', slug, 'index.pdf');
    assert.ok(existsSync(pdfPath), `missing ${pdfPath}`);

    // Citation apparatus (cite links, References heading, backlinks) is only
    // required when the document actually cites - a bibliography-free page
    // must not fail for lacking references.
    const citesInSource = /\[@/.test(qmdSrc) || /^nocite:/m.test(qmdSrc);
    if (citesInSource || results['cite-keys'].length > 0) {
      assert.ok(
        results['cite-keys'].length >= 1,
        `expected at least one citation, got ${JSON.stringify(results['cite-keys'])}`,
      );
      assert.equal(results['references-headings'], 1, 'expected exactly one References heading');
      assert.ok(results['refs-page'] !== null, 'References heading has no location');

      const links = parsePdfLinks(pdfPath);

      // Typst query pages are 1-indexed; PDF page indexes are 0-based.
      const citePages = new Set(results['cite-pages'].map((p) => p - 1));
      const refsPage = results['refs-page'] - 1;
      assert.ok(
        links.some((l) => citePages.has(l.from) && l.to === refsPage),
        `no citation->reference link in ${pdfPath}: ${JSON.stringify(links)}`,
      );
      assert.ok(
        links.some((l) => l.from === refsPage && citePages.has(l.to)),
        `no reference->citation backlink in ${pdfPath}: ${JSON.stringify(links)}`,
      );
    } else {
      assert.equal(results['cite-keys'].length, 0, 'uncited doc rendered citations');
      assert.equal(results['references-headings'], 0, 'uncited doc rendered a References heading');
    }
  });
}
