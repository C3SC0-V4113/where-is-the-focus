---
name: focus-indicator
description: 'Designs the focus indicator. Shows focus for keyboard users only (:focus-visible), chooses between a single and a double ring, reaches 3:1 on any background and fixes broken rings on linked images. Use it when the focus ring shows after a click, when outline: none removes focus, or when the ring is hard to see or broken.'
license: MIT
---

# Focus indicator

What focus looks like: the selector, the shape of the ring and its contrast. High contrast mode lives in `focus-forced-colors`, whatever covers focus in `focus-not-obscured` and the alternatives to the ring in `focus-creative`.

Load the reference for the project's stack. If a sibling skill named here is not installed, say so and carry on with WCAG:

| Stack            | Reference                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| CSS              | [references/css.md](references/css.md)                                                            |
| Tailwind v4 / v3 | [references/tailwind.md](references/tailwind.md)                                                  |
| shadcn/ui        | [references/tailwind.md](references/tailwind.md) and [references/shadcn.md](references/shadcn.md) |

## Keyboard, not click

`:focus` matches any focus, including after a click. `:focus-visible` matches only when the browser thinks the user needs to see it: when using the keyboard, or when a script moves focus after the keyboard was used. It works in every current browser since 2022. This one selector swap settles almost every complaint: mouse users stop seeing rings and keyboard users keep them.

`:focus` is correct in text fields and on the skip link (see `focus-management`).

If a component library applies focus with `:focus` or with its own class (`.Mui-focusVisible`), adjust its theme tokens instead of overriding it with global CSS.

## A ring built for its background

A one-color ring works on one background and vanishes on another: on the brand color it can drop to 1:1. A **double ring**, with one light band and one dark band, always has a band that contrasts. Use it when focus appears on dark, brand, photo or gradient backgrounds. On white the two look almost identical, which is why the difference is easy to miss in review.

Dashed and dotted rings are fine on a flat color. On a photo their gaps let the image through and the outline fragments.

Measure the contrast of the band that stands out most against **each** background where it appears. A token or `currentColor` only passes if that measurement passes.

## A ring that sits outside the control

Brackets, corners, frames and large offsets are drawn outside the element. Whatever is drawn there lands on top of the neighbor: an open accordion panel, the next card, the next row. Check the indicator with the neighbor open:

- Keep the extension small (8 px past the control at most) and `pointer-events: none`, so it never steals clicks.
- The drawn part must not hide or reduce the contrast of neighboring text. A thin stroke is fine; a filled veil is not.
- Give the control `scroll-margin` equal to the extension, or the viewport edge will clip it after Tab (see `focus-not-obscured`).
- If it still collides, draw it inside (`outline-offset` negative, `inset-ring`).

For example, four corner marks 8 px outside an accordion trigger need `scroll-margin: 8px` on the trigger and a check with the panel open. If the marks are separate elements, make them `aria-hidden`. Under `forced-colors`, hide them and let the transparent outline take over.

## Elements that wrap images

An inline `<a>` around an `<img>` produces a box shorter than the image, with a gap underneath, and the ring looks broken. The link must be `display: block` with the same `border-radius` as the image. Separate the ring from the photo by 4-6 px with `outline-offset`, or draw it inside if an `overflow: hidden` or a neighboring card would clip it.

## Starting values

3 px width, 3 px offset and a focus color with at least 3:1 against the surface. For 2.4.13 (AAA), a solid 2 px perimeter with 3:1 of change already passes.

Name the tokens the same everywhere (`--focus-color`, `--focus-gap`, `--focus-width`, `--focus-offset`, plus `--focus-color-on-dark` for dark or brand surfaces). `focus-design-system` defines them.

## Links that wrap

An inline link that breaks across lines is several boxes. An indicator that paints a background, padding or a shadow on the link (a marker fill, a highlighter) is cut at each break unless the link has `box-decoration-break: clone`, set on the resting rule together with any padding so focus moves nothing (`box-decoration-clone` in Tailwind v4, which emits the `-webkit-` prefix too). Write both forms: WebKit reads only the prefixed property and Firefox only the plain one. A plain outline already follows each line and needs nothing.

## Neighbors that paint over the ring

In segmented controls, tabs, button groups and rows of adjacent links, a later sibling's background covers the part of the ring that reaches into it. Raise the focused one (`z-index: 1` in the focused rule, with `position: relative` only if the element is static, since it would break an absolute or sticky one) and set `isolation: isolate` on the group so the raise stays inside it; with a sticky header at `z-index: 10`, a bare `z-10` on the button paints over the header. Or leave a gap at least as wide as the ring's reach. `focus-not-obscured` covers the other things that hide a ring.

## Animation

The ring appears complete on the first frame. Someone pressing Tab quickly must never see it half drawn, so do not put a transition on the focused state. If the exit animates, keep the transition in the resting rule and set `transition: none` (`focus-visible:transition-none`) in the focused one. Under `prefers-reduced-motion: reduce` nothing animates.

**`transition: all` animates the ring.** `outline`, `box-shadow` and Tailwind's `ring-*` are transitionable, so `transition: all` (`transition-all`) fades the ring in over 150 ms or more. List only the properties you mean, and know what a shorthand includes: `transition-colors` also animates `outline-color` and `border-color`, and `transition-[color,box-shadow]` and `transition-shadow` animate the ring. Pair any of them with `transition-none` on the focused state (`focus-visible:transition-none`). Several shadcn/ui components ship `transition-all`, `transition-[color,box-shadow]` or `transition-shadow` (see `references/shadcn.md`).

## What to look for in a review

| Pattern                                                      | Fix                                           |
| ------------------------------------------------------------ | --------------------------------------------- |
| `:focus` / `focus:` on buttons and links (not the skip link) | `:focus-visible` / `focus-visible:`           |
| `outline: none` with no replacement                          | Restore the ring with the token               |
| One-color ring on brand, dark or photo                       | Double ring                                   |
| Ring with opacity                                            | Opaque color with 3:1                         |
| Inline `<a>` wrapping `<img>`                                | `display: block` and inherited radius         |
| Brackets or a large offset over a neighbor                   | Shrink it, `scroll-margin`, or draw it inside |
| Next sibling's background covers the ring                    | `z-index: 1` when focused, group `isolate`    |
| Fill or padding cut on a wrapped link                        | `box-decoration-break: clone` with `-webkit-` |
| `transition: all` / `transition-all`                         | List the properties; no transition on focus   |
