---
name: focus-management
description: Decides where focus goes when modals open or close, views change in an SPA or items are deleted, and adds skip links and focusable scrolling regions (WCAG 2.4.3, 2.4.1, 2.1.1).
---

# Focus management

When a modal opens, a view changes or an item is deleted, whatever had focus can disappear or end up out of context. If nobody decides where focus goes, the browser leaves it on `<body>` and keyboard and screen reader users lose their place.

**Moving focus is mandatory (2.4.3). Whether it shows is up to `:focus-visible`.** With the mouse the return is not visible; with Esc or the keyboard it is. That split settles the complaint "after I close the modal the button stays highlighted".

Load the reference for the stack. The JS is the same in all of them; only the styles change.

| Stack    | Reference                                        |
| -------- | ------------------------------------------------ |
| CSS      | [references/css.md](references/css.md)           |
| Tailwind | [references/tailwind.md](references/tailwind.md) |

## Where focus goes

| Situation                        | Destination                                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Opening a modal                  | The first useful element. If the action is destructive, the safe button (Cancel), so a repeated Enter deletes nothing. |
| Closing a modal, menu or popover | The element that opened it.                                                                                            |
| Changing views in an SPA         | The new view's heading, with `tabindex="-1"`, and update `document.title`.                                             |
| Deleting from a list             | The next item; if none, the previous one; if the list is now empty, its heading. Announce it with `aria-live`.         |
| Jumping to the content           | The start of the content (see "Skip link": do not make the whole `<main>` focusable).                                  |

## Modals

Prefer `<dialog>` with `showModal()`: it traps focus, makes the background inert, closes with Esc, focuses the `autofocus` element and returns focus on close. A custom overlay needs `role="dialog"`, `aria-modal="true"`, `inert` on the background, initial focus and a manual return.

If a browser shows the ring when focus returns after a click, use the **silent return**: mark only that return and drop the mark as soon as the user presses a key. Never hide focus from keyboard users.

## View changes

Many SPA routers do not move focus on their own. Check with Tab before calling it done. The heading is not a control: no mark with the mouse, a discreet mark with the keyboard.

## Skip link (2.4.1)

The first focusable element, hidden until it receives focus.

- Never `display: none` or `visibility: hidden`: they cannot receive focus. Move it out of view.
- Use `:focus`, not `:focus-visible`: it is only reachable by keyboard and must always show.
- Design it like a system button; it is the first thing a keyboard user sees.
- With a sticky header, the target ends up underneath: apply `focus-not-obscured`.

### Do not make a large container focusable

The old advice was `tabindex="-1"` on `<main>` so the link could focus it. That has a cost: a focusable container also takes focus when you **click anywhere inside it** on non-focusable content. Sequential navigation then starts from the container, and in Chromium the next Tab can jump back to the beginning of the page instead of continuing from where the user clicked. The bigger the container (`<main>`, a wrapper `<div>`, a whole section), the more clicks it hijacks.

Rules:

1. Do not put `tabindex="-1"` on `<main>`, wrappers or sections that people click inside.
2. A skip link to a plain `href="#content"` already moves the browser's sequential navigation starting point to the target: the next Tab continues inside the content, with no `tabindex`.
3. `tabindex="-1"` is for small, deliberate targets: a heading, a status message, a dialog title.
4. If the target must receive real focus (so screen readers announce it), give it the tabindex only for the jump and take it away afterwards (see the CSS reference).
5. Test it: click on empty text inside the content, then press Tab. Focus should land on the next control after the click, not at the top of the page.

<!-- TODO(phase 26): confirm the final fix adopted by the where-is-the-focus site for its `<main>` skip-link target and update rules 2 and 4 and the CSS reference to match. -->

## Scrollable regions (2.1.1)

A wide table, a code block or a fixed-height panel only scrolls with the keyboard if it can receive focus. Chrome (130+) and Firefox make them focusable when nothing focusable is inside; Safari does not. What works everywhere: `tabindex="0"`, `role="region"`, an accessible name and a ring that the scroll itself cannot clip (outside, with `outline-offset`).

## tabindex

- `0`: joins the natural order. For custom controls and scrollable regions.
- `-1`: focusable only by script. For headings, status messages and inactive members of a composite component. Not for large containers.
- Positive: never. Fix the DOM order instead.

## Check

- [ ] When a modal, menu or popover closes, focus returns to the trigger.
- [ ] A destructive dialog opens on the safe button.
- [ ] When the view changes, focus goes to the new heading and `document.title` changes.
- [ ] When something is deleted, focus goes to the next item, the previous one or the heading, and it is announced.
- [ ] There is a skip link that shows when it receives focus.
- [ ] Clicking inside the content and pressing Tab continues from the click (no `tabindex` on a large container).
- [ ] Every scrollable region can be focused and has a name.
