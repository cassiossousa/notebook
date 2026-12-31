// Numeric CSL styles render the entry label ("[1]") in .csl-left-margin;
// turn it into the backlink to the citation. Citation anchors lack ids,
// so assign them first. Author-date entries have no numeric label.
const NAVBAR_OFFSET = '5rem';

export function linkReferenceBacklinks(root = document) {
  const doc = root.ownerDocument ?? document;
  let n = 0;
  root.querySelectorAll('a[role="doc-biblioref"]').forEach((a) => {
    const entry = doc.getElementById(a.hash.slice(1));
    if (!entry) return;
    if (!a.id) {
      a.id = `cite-${++n}`;
      // scrollIntoView honors scroll-margin; Quarto's zen-scroll bypasses it.
      a.style.scrollMarginTop = NAVBAR_OFFSET;
    }
    const label = entry.querySelector('.csl-left-margin');
    if (label && !label.dataset.bibLinked) {
      label.dataset.bibLinked = '1';
      const link = doc.createElement('a');
      link.href = `#${a.id}`;
      link.title = 'Back to citation';
      // zen-scroll intercepts fragment clicks and scrolls to the raw offset,
      // hiding the target under the fixed navbar; scrollIntoView honors
      // scroll-margin instead.
      link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        a.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      while (label.firstChild) link.appendChild(label.firstChild);
      label.appendChild(link);
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => linkReferenceBacklinks());
  } else {
    linkReferenceBacklinks();
  }
}
