---
name: focus-not-obscured
description: Stops sticky headers, banners, chats or an overflow from covering or clipping the focused element (WCAG 2.4.11, 2.4.12 and 2.4.7). Use it with sticky or fixed elements and scrolling containers.
license: MIT
---

# Nothing covers the focus

When you press Tab, the browser only scrolls the page if the next element is **out** of view. A sticky header or a cookie banner is inside the view, so the element can end up underneath without the browser noticing. `scroll-padding` tells it how much space is taken.

Load the reference for the stack:

| Stack    | Reference                                        |
| -------- | ------------------------------------------------ |
| CSS      | [references/css.md](references/css.md)           |
| Tailwind | [references/tailwind.md](references/tailwind.md) |

## Criteria

- **2.4.11 (AA):** passes if at least part of the focused element stays in view. It is the minimum, not the goal.
- **2.4.12 (AAA):** nothing may cover even a part. A well-measured `scroll-padding` meets both.
- **2.4.7 (AA):** the one that applies to a clipped ring. The element is in view, but if an `overflow` cuts the indicator until it cannot be seen, focus is not visible.

## Covered: fixed elements

- Reserve the header's height at the top and the banner's or bottom bar's height at the bottom.
- If the scroll belongs to a container and not the page, the `scroll-padding` goes on that container.
- If the height changes (responsive layouts, notices that appear, larger text), **measure it** with a `ResizeObserver` and write it to a custom property instead of guessing. A fixed `72px` breaks when the header wraps at 320 px or the user enlarges the text to 200%. Add a small margin (8 px) to the measured value so the ring is not flush with the bar.
- A banner that fills half the screen covers focus even with `scroll-padding`, because little useful space remains. Recommend a thin strip.
- In-page anchors (`#section`) need the same; the document's `scroll-padding` covers them too.
- Test the worst case: at 320 px with 200% text the banner alone can be taller than the old fixed padding. The target can still be partly covered when it is taller than the space left; what you must never allow is a target that is entirely covered.

## Also give the control its own margin

`scroll-margin` on the focusable element reserves room for the ring (and for any decoration drawn outside it) against the viewport edge. Without it, a ring that reaches 7 px past the control is cut by the window after a real Tab. Use `scroll-margin` equal to the widest extent of the indicator (`scroll-my-2` for an 8 px decoration).

## Covered: a neighbor's background

A later sibling (the next tab, segment or button in a group) can paint over the part of the ring that reaches into it. Raise the focused one with `position: relative; z-index: 1`; see `focus-indicator`.

## Clipped: overflow

`overflow: hidden` or `auto` on a parent cuts everything that leaves it, and the ring sits outside the element. In carousels and scrolling lists, the top and bottom are not visible.

- Leave padding on the container of at least ring width + offset (the widest reach of the indicator, such as 2 px offset + 5 px shadow = 7 px).
- Or draw the indicator inside (negative `outline-offset` or an `inset` shadow).
- **Tab lists are a common trap.** A row of tabs inside `overflow-x: auto` clips the ring of every tab. Prefer to let it wrap (`flex-wrap`) and grow in height, with `h-auto min-h-*` instead of a fixed `h-8`: every tab stays visible. If a fixed height must stay at desktop widths, apply wrapping only at the narrow breakpoint. If the design needs a scrolling row (many tabs, a native-like mobile bar), use one of the two fixes above and add `scroll-padding-inline`, so the focused tab is not flush with the edge. Walk it with the arrow keys: each tab must scroll into view with its whole ring; if it does not, call `scrollIntoView({ block: 'nearest', inline: 'nearest' })` on focus. Either way, the whole ring must be inside every `overflow` ancestor.

To verify, climb the ancestors of the focused element and check that its box plus the ring's reach fits inside every ancestor whose `overflow` is not `visible`.

## Test both directions

With Tab the focus collides with whatever is fixed at the bottom; with Shift+Tab, with the header. Check both, at desktop and mobile widths, and with larger text.
