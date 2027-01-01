#!/usr/bin/env bash
# Tests filters/conditional-refs.lua through pandoc's native AST output.
# Exits non-zero on the first failed assertion.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FILTER="$ROOT/filters/conditional-refs.lua"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if command -v pandoc >/dev/null 2>&1; then
  PANDOC=(pandoc)
elif command -v quarto >/dev/null 2>&1; then
  PANDOC=(quarto pandoc)
elif [ -f "/c/Program Files/Quarto/bin/quarto.exe" ]; then
  PANDOC=("/c/Program Files/Quarto/bin/quarto.exe" pandoc)
else
  echo "test-conditional-refs: pandoc not found (install Quarto or pandoc)" >&2
  exit 1
fi

run_filter() {
  "${PANDOC[@]}" -f markdown -t native --lua-filter "$FILTER" "$1"
}

fail() { echo "FAIL: $1" >&2; exit 1; }

# --- fixture: document with a citation keeps the References section ---
cat > "$TMP/with-cite.md" <<'MD'
---
title: Cited
bibliography: refs.bib
---

## Introduction

Cited work [@doe2020].

::: {.content-visible when-format="html"}

## References

:::

::: {#refs}
:::
MD

OUT="$(run_filter "$TMP/with-cite.md")"
grep -q 'Str "References"' <<<"$OUT" || fail "cited doc lost the References heading"
grep -q '"refs"' <<<"$OUT" || fail "cited doc lost the #refs div"
echo "ok - cited document keeps References section"

# --- fixture: uncited document drops heading, div, and bibliography ---
cat > "$TMP/no-cite.md" <<'MD'
---
title: Uncited
bibliography: refs.bib
bibliographystyle: ieee
---

## Introduction

No citations here.

::: {.content-visible when-format="html"}

## References

:::

::: {#refs}
:::
MD

OUT="$(run_filter "$TMP/no-cite.md")"
grep -q 'Str "References"' <<<"$OUT" && fail "uncited doc kept the References heading"
grep -q '"refs"' <<<"$OUT" && fail "uncited doc kept the #refs div"
echo "ok - uncited document drops References section"

# bibliography metadata must be cleared too, or Typst emits an empty
# 'References' title from bibliography(title: ...)
JSON="$("${PANDOC[@]}" -f markdown -t json --lua-filter "$FILTER" "$TMP/no-cite.md")"
grep -q '"bibliography"' <<<"$JSON" && fail "uncited doc kept bibliography metadata"
echo "ok - uncited document clears bibliography metadata"

# --- fixture: nocite counts as referenced ---
cat > "$TMP/nocite.md" <<'MD'
---
title: Nocite
bibliography: refs.bib
nocite: "@*"
---

## Introduction

No visible citations, but nocite pulls everything in.

::: {.content-visible when-format="html"}

## References

:::

::: {#refs}
:::
MD

OUT="$(run_filter "$TMP/nocite.md")"
grep -q 'Str "References"' <<<"$OUT" || fail "nocite doc lost the References heading"
echo "ok - nocite document keeps References section"

echo "test-conditional-refs: all assertions passed"
