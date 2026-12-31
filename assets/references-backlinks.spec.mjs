import '../scripts/dom-setup.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkReferenceBacklinks } from './references-backlinks.mjs';

const FIXTURE = `
<p>Lazy walk mixes in <span class="citation"><a href="#ref-levin2017markov" role="doc-biblioref">[1]</a></span>.</p>
<div id="refs">
  <div class="csl-entry" id="ref-levin2017markov">
    <div class="csl-left-margin">[1]</div>
    <div class="csl-right-inline">D. A. Levin and Y. Peres, <em>Markov chains</em>.</div>
  </div>
</div>`;

function reset(body) {
  document.body.innerHTML = body;
}

test('assigns cite ids and wraps the numeric label in a backlink', () => {
  reset(FIXTURE);
  linkReferenceBacklinks(document);
  const cite = document.querySelector('a[role="doc-biblioref"]');
  assert.equal(cite.id, 'cite-1');
  assert.equal(cite.style.scrollMarginTop, '5rem');
  const link = document.querySelector('#refs .csl-left-margin a');
  assert.ok(link, 'label wrapped in anchor');
  assert.equal(link.getAttribute('href'), '#cite-1');
  assert.equal(link.title, 'Back to citation');
  assert.equal(link.textContent.trim(), '[1]');
});

test('backlink click prevents default and scrolls the citation into view', () => {
  reset(FIXTURE);
  linkReferenceBacklinks(document);
  const cite = document.querySelector('a[role="doc-biblioref"]');
  let scrolled = 0;
  cite.scrollIntoView = () => scrolled++;
  const link = document.querySelector('#refs .csl-left-margin a');
  const event = new window.MouseEvent('click', { bubbles: true, cancelable: true });
  link.dispatchEvent(event);
  assert.equal(event.defaultPrevented, true);
  assert.equal(scrolled, 1);
});

test('is idempotent across repeated runs', () => {
  reset(FIXTURE);
  linkReferenceBacklinks(document);
  linkReferenceBacklinks(document);
  assert.equal(document.querySelectorAll('#refs .csl-left-margin a').length, 1);
  assert.equal(document.querySelectorAll('a[id^="cite-"]').length, 1);
});

test('assigns ids but skips labels for author-date entries', () => {
  reset(`
<p><span class="citation"><a href="#ref-doe2020" role="doc-biblioref">Doe 2020</a></span></p>
<div id="refs"><div class="csl-entry" id="ref-doe2020"><div class="csl-right-inline">J. Doe, Title.</div></div></div>`);
  linkReferenceBacklinks(document);
  const cite = document.querySelector('a[role="doc-biblioref"]');
  assert.equal(cite.id, 'cite-1');
  assert.equal(document.querySelector('#refs a'), null);
});

test('keeps existing anchor ids and links to them', () => {
  reset(`
<p><span class="citation"><a id="existing" href="#ref-x" role="doc-biblioref">[1]</a></span></p>
<div id="refs"><div class="csl-entry" id="ref-x"><div class="csl-left-margin">[1]</div><div class="csl-right-inline">Ref.</div></div></div>`);
  linkReferenceBacklinks(document);
  const cite = document.querySelector('a[role="doc-biblioref"]');
  assert.equal(cite.id, 'existing');
  assert.equal(document.querySelector('#refs .csl-left-margin a').getAttribute('href'), '#existing');
});
