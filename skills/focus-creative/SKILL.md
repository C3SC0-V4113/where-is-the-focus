---
name: focus-creative
description: 'Focus states built into the design, beyond the ring: lines, fills, underlines, frames, veils and chips. Use it when the ring does not fit the brand or the team wants focus removed.'
license: MIT
---

# Creative focus

WCAG does not ask for a ring; it asks that you can see where focus is. Any visual change works if it meets the conditions below. The basics (`:focus-visible`, contrast, double ring) are in `focus-indicator`.

Load the reference for the stack. Both have the same patterns with the same numbers:

| Stack    | Reference                                        |
| -------- | ------------------------------------------------ |
| CSS      | [references/css.md](references/css.md)           |
| Tailwind | [references/tailwind.md](references/tailwind.md) |

## The five conditions

1. **Contrast between states.** What changes (line, fill, frame) has 3:1 against how it was before. A soft shadow, a scale or a 5-10% tint does not get there.
2. **Not color alone.** A change of hue is lost with low vision or color blindness. Add shape: width, a line, an icon or a frame.
3. **Distinguishable from hover.** The mouse can rest on one card while the keyboard is on another. If both states are identical, it looks like two elements are focused. Focus may inherit hover if it adds something only the keyboard sees.
4. **Nothing clips it, nothing collides with it.** An `overflow: hidden` on the parent cuts outer frames and shadows. If you need it, draw the indicator inside. Anything drawn outside the control (corners, frames, large offsets) must also be checked against its neighbors, such as an open accordion panel or the next card.
5. **Contrast at every frame, not only at the end.** An effect that animates (a fill that sweeps, a text color that changes) must keep 3:1 (4.5:1 for text) in the middle of the transition. A text that changes color all at once while the fill is still arriving is white on white for a few frames. Sweep the fill and the text together, in lockstep.

And in every pattern: **a transparent outline underneath** (see `focus-forced-colors`) and animations switched off with `prefers-reduced-motion`.

## Catalog

| #   | Pattern                             | For                                 | Meets                                 |
| --- | ----------------------------------- | ----------------------------------- | ------------------------------------- |
| 1   | Growing line under the field        | Text fields                         | 2.4.7 · 1.4.11 · 2.4.13 at about 5 px |
| 2   | Fill with a side bar                | Text fields                         | 2.4.7 · 1.4.11                        |
| 3   | Button that inverts                 | Outline buttons                     | 2.4.7 · 2.4.13                        |
| 4   | Partial and full underline          | Navigation                          | 2.4.7 · 1.4.11                        |
| 5   | Highlighter                         | Links inside text                   | 2.4.7 · 2.4.13                        |
| 6   | Viewfinder corners                  | Cards, plans                        | 2.4.7 · 1.4.11                        |
| 7   | Brand veil                          | Linked images                       | 2.4.7 · 2.4.13                        |
| 8   | Focus inherits hover                | Image cards                         | 2.4.7 · 2.4.13                        |
| 9   | Black and white to color, plus text | Galleries                           | 2.4.7 (color alone: doubtful)         |
| 10  | Marked row                          | Menus and lists                     | 2.4.7 · 1.4.11                        |
| 11  | Ring with a gap                     | Images                              | 2.4.7 · 2.4.13                        |
| 12  | Inner ring                          | Images in a grid or with `overflow` | 2.4.7 · 2.4.13                        |
| 13  | Frame that draws itself             | Images, brand pieces                | 2.4.7 · 2.4.13                        |
| 14  | Action chip                         | Light photos                        | 2.4.7 · 2.4.13                        |

## Notes by pattern

1. **Growing line.** Goes from 1.5 px gray to 3 px brand from the center, and the label changes color. In text fields focus also shows after a click, and that is correct.
2. **Fill with a bar.** The tint alone would be too little; the 5 px bar is what guarantees contrast.
3. **Button that inverts.** Fills with the text color. The change covers the whole surface.
4. **Partial and full underline.** With the mouse, a short stroke; with the keyboard, the whole word and the brand color.
5. **Highlighter.** The background sweeps across the link and the text turns light. It uses `color: transparent` with `background-clip: text`, which brings three obligations:
   - **A fallback first.** Without text clipping the link keeps its color and gets a plain outline. Only inside `@supports` do you make the text transparent.
   - **Guard the exact syntax you use.** Test `@supports (background: linear-gradient(#000 0 0) text)` when the effect uses the `text` keyword in the shorthand; a guard on a different spelling (`background-clip: text`, a prefixed form) does not guarantee that the one you use works. If the guard and the effect disagree, the text can turn transparent in a browser that cannot paint it.
   - **Restore the text in forced colors.** `background: none; color: LinkText` inside `@media (forced-colors: active)`, otherwise the text vanishes (see `focus-forced-colors`).
   - **Sweep text and fill together** (condition 5): use one text layer per color and the same `background-size` transition on all of them, so no frame has light text over an unpainted background. Check 4.5:1 of the text over the fill and of the unswept text over the page.
6. **Viewfinder.** Four corner marks, like a camera's focus. Less weight than a full frame. They are drawn outside the card (`inset: -8px`); check them against the neighbors, keep them `pointer-events: none`, give the card `scroll-margin` equal to the reach, and hide them under `forced-colors` where the outline takes over.
7. **Veil.** The largest possible indicator. With the keyboard add an inner white border to tell it apart from hover.
8. **Inherits hover.** The easiest to sell, because it reuses an approved state. Never only a shadow or a scale: add something solid.
9. **B/W to color.** A saturation change may fall under 3:1 on photos with little color. The underline and the arrow on the title make it safe.
10. **Marked row.** Tint, bold and a › cursor, like operating system menus.
11. **Gap.** 4-6 px of space: the ring frames the photo instead of sticking to it.
12. **Inner.** Does not leave the grid or hit neighboring cards, and survives `overflow: hidden`.
13. **Frame that draws itself.** A pseudo-element that appears with a small bounce. It feels part of the brand, not a warning.
14. **Chip.** Focus reveals what will happen on activation. Useful where a thin ring gets lost.

## Before delivering a pattern

- [ ] The change between states has 3:1 and does not depend on hue alone.
- [ ] It is distinguishable from hover.
- [ ] No `overflow` clips it and it does not land on top of a neighbor's content.
- [ ] It has a transparent outline underneath and is visible with `forced-colors: active`, text included.
- [ ] Any `color: transparent` is guarded by an `@supports` that tests the exact syntax in use.
- [ ] It respects `prefers-reduced-motion`.
- [ ] Text that changes color keeps 4.5:1, also halfway through the transition.
