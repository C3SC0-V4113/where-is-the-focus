---
name: focus-forced-colors
description: Keeps focus visible in Windows high contrast mode (forced-colors). Use it when focus relies on shadows, rings, fills or pseudo-elements, or with virtual focus.
license: MIT
---

# Focus in high contrast mode

With a Windows contrast theme active, the browser enters `forced-colors: active`. It swaps the page's colors for system colors and **removes every `box-shadow`** and author backgrounds. A focus built only from a shadow, `ring-*`, a background change or a `::before` vanishes. It fails 2.4.7 even though it looks perfect in normal mode.

The `outline` survives: the system repaints it in its own color, **even if you declared it `transparent`**. That is the whole technique.

Load the reference for the stack:

| Stack             | Reference                                        |
| ----------------- | ------------------------------------------------ |
| CSS               | [references/css.md](references/css.md)           |
| Tailwind / shadcn | [references/tailwind.md](references/tailwind.md) |

## Rules

1. **A transparent outline underneath** any indicator that is not an `outline`: 2 px, solid and transparent. It is invisible in normal mode and the system paints it in high contrast.
2. **Optional reinforcement** with a system color (`Highlight`, `CanvasText`) inside `@media (forced-colors: active)`.
3. **Virtual focus** (an `.is-active` class, the option of an `aria-activedescendant`, an element marked by JS) has no `:focus-visible` of its own. It needs its own `outline` under `forced-colors`.
4. **Avoid `forced-color-adjust: none`** except on logos or color swatches. It switches off the system's adaptation and the contrast becomes your responsibility.
5. **Border width and style survive; border color does not.** In forced colors both states get the same system color, so a change that only alters `border-color` disappears. Signal state with border width or style, an underline or the outline. A `background` change does not survive either.
6. **Text hidden to make an effect work must come back.** Effects that set `color: transparent` and paint the text through `background-clip: text` lose their background in forced colors, so the text becomes invisible. Restore it inside `@media (forced-colors: active)` with `color: LinkText` (or `CanvasText`) and `background: none`. See `focus-creative`.
7. **Decorations can hide.** Drawn extras (corners, frames, veils) can be `display: none` under `forced-colors` when the transparent outline already gives focus, so system colors never fight them.

## How to test it

Chrome or Edge → DevTools → ⋮ menu → More tools → Rendering → _Emulate CSS media feature forced-colors_ → `active`. Walk through with Tab. If focus disappears on any control, the transparent outline is missing. Also read the text of every effect that hides it: if a link or a label goes blank, rule 6 is missing.

An approximate simulation does not replace a real test: on Windows the colors depend on the chosen theme.

## Severity

An indicator that disappears under `forced-colors: active` is `HIGH`: someone using high contrast cannot see where they are. Text that disappears under `forced-colors` is also `HIGH`.
