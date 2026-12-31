import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { before, test } from 'node:test';

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const qmd = path.join(projectDir, 'index.qmd');
const typFile = path.join(projectDir, 'index.typ');
const testTypFile = path.join(projectDir, 'index.test.typ');

const onWindows = process.platform === 'win32';

function resolveOnPath(name) {
  const dirs = (process.env.PATH || '').split(path.delimiter);
  // Prefer real executables: .cmd shims need a shell and break on spaced paths.
  const candidates = onWindows ? [`${name}.exe`, `${name}.cmd`, name] : [name];
  for (const dir of dirs) {
    for (const candidate of candidates) {
      const full = path.join(dir, candidate);
      if (existsSync(full)) return full;
    }
  }
  return null;
}

function resolveQuarto() {
  return (
    process.env.QUARTO ||
    resolveOnPath('quarto') ||
    (onWindows ? 'C:\\Program Files\\Quarto\\bin\\quarto.exe' : null)
  );
}

function resolveTypst() {
  return (
    process.env.TYPST ||
    resolveOnPath('typst') ||
    (onWindows ? 'C:\\Program Files\\Quarto\\bin\\tools\\x86_64\\typst.exe' : null)
  );
}

function run(cmd, args, cwd) {
  const result = spawnSync(cmd, args, {
    cwd,
    encoding: 'utf8',
  });
  assert.equal(
    result.status,
    0,
    `${cmd} ${args.join(' ')} failed:\n${result.stdout}\n${result.stderr}`,
  );
  return result.stdout;
}

// Appends a context block that dumps the document model as <pdf-contract-results>
// metadata, then queries it back as JSON.
const PROBE = `
#context {
  let links = query(link)
  let cites = query(cite)
  let headings = query(heading)
  let images = query(image)
  [#metadata((
    cite-keys: cites.map(c => str(c.key)),
    cite-pages: cites.map(c => c.location().page()),
    links: links.map(l => (
      body: repr(l.body),
      page: l.location().page(),
      dest-page: if type(l.dest) == location { l.dest.page() } else { none },
    )),
    references-headings: headings.filter(h => h.body == [References]).len(),
    images: images.map(i => i.source),
  )) <pdf-contract-results>]
}
`;

let results;

before(() => {
  const quarto = resolveQuarto();
  const typst = resolveTypst();
  assert.ok(quarto, 'quarto CLI not found (set QUARTO or add to PATH)');
  assert.ok(typst, 'typst CLI not found (set TYPST or add to PATH)');

  run(quarto, ['render', qmd, '--to', 'preprint-typst'], projectDir);
  assert.ok(existsSync(typFile), 'quarto render did not produce index.typ');

  writeFileSync(testTypFile, readFileSync(typFile, 'utf8') + PROBE);
  try {
    const stdout = run(
      typst,
      ['query', '--root', projectDir, testTypFile, '<pdf-contract-results>'],
      projectDir,
    );
    const parsed = JSON.parse(stdout);
    assert.ok(parsed.length > 0, 'typst query returned no <pdf-contract-results>');
    results = parsed[0].value;
  } finally {
    rmSync(testTypFile, { force: true });
  }
});

test('document cites the expected key', () => {
  assert.ok(
    results['cite-keys'].some((k) => k.includes('levin2017markov')),
    `expected levin2017markov citation, got ${JSON.stringify(results['cite-keys'])}`,
  );
});

test('references section heading appears exactly once', () => {
  assert.equal(results['references-headings'], 1);
});

test('both figures are embedded in the PDF', () => {
  assert.equal(results.images.length, 2, JSON.stringify(results.images));
  assert.ok(results.images.some((s) => String(s).includes('trajectory')));
  assert.ok(results.images.some((s) => String(s).includes('histogram')));
});

test('bibliography entries link back to their citation pages', () => {
  const citePages = new Set(results['cite-pages']);
  const backrefs = results.links.filter(
    (l) =>
      l['dest-page'] !== null &&
      citePages.has(l['dest-page']) &&
      l.page > Math.min(...citePages),
  );
  assert.ok(
    backrefs.length >= 1,
    `expected >=1 backref link to a citation page, got ${JSON.stringify(results.links)}`,
  );
});
