---
name: slides
description: "Build clean, editable slide decks with pptxgenjs and matplotlib: plain black-and-white title+body layouts using real placeholders, Cambria bold headings, Calibri Light body, default matplotlib colors with shared TSV data, and safe regeneration around hand edits. Use for /slides or when creating or updating presentation decks."
metadata:
  author: Matchy
  version: "2026.12.14"
  source: Hand-written at https://github.com/matchy233/skills
---

# Slides

Default design and generation rules for presentation decks. Ask before changing typography or layout.

## Layout and Typography

- Use a plain black-and-white style like a minimal Google Slides theme.
- Build every slide as title + body from real layout placeholders (`pptxgenjs` `defineSlideMaster` + `placeholder`) so text stays editable and new slides inherit the layout.
- Avoid cards, boxes, colored kickers, dark bars, and dark title slides.
- Headings: **Cambria** bold. Body text: **Calibri Light**. Requests to adjust body fonts to Calibri Light apply to body text only; keep headings in Cambria bold.

## Figures and Color

- Draw charts and figures with `matplotlib` (never native PPTX charts).
- Use `matplotlib` default colors (`C0`, `C1`, `C2`, ...) instead of muted grays. Do not highlight individual bars unless asked.
- Save the numbers behind each figure as a tab-separated `.txt` file with a source line so figures and tables stay reproducible.
- Restrict color to places where it carries meaning (figures, domain diagrams).

## Preserving Hand Edits

- Before regenerating a deck the user may have edited by hand, diff their `.pptx` against the previous generated file and port their text edits back into the generator script.
- Check for an open-file lock (`~$*.pptx`) and write to a new filename instead of overwriting a deck the user may have open.

## `pptxgenjs` 4.0.1 Pitfalls

- **Title alignment:** Title placeholders default to centered. Set left alignment on title placeholders, not on body placeholders.
- **Mixed bold + plain bullets:** Combining a bold label and plain text inside one bulleted paragraph emits a second `<a:pPr>` with `buNone`. Post-process the slide XML to keep only the first `<a:pPr>`.
- **Numbered lists:** Numbered bullets default to `startAt=1` on every item. Set `startAt` explicitly.
