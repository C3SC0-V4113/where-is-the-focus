---
name: focus-management
description: 'Decides where focus goes when modals open or close, views change in an SPA or items are deleted, and adds skip links and focusable scrolling regions (WCAG 2.4.3, 2.4.1, 2.1.1). Use it for a skip link, focus lost after closing a modal or deleting an item, a tabindex on a large container, or text made focusable so screen readers read it.'
license: MIT
---

# Focus management

When a modal opens, a view changes or an item is deleted, whatever had focus can disappear or end up out of context. If nobody decides where focus goes, the browser leaves it on `<body>` and keyboard and screen reader users lose their place.

**Move focus whenever the place it was in disappears or changes, so the order still makes sense (2.4.3). Whether it shows is up to `:focus-visible`.** Open and close with the mouse and the return usually shows no ring; close with the keyboard and it does. That split settles the complaint "after I close the modal the button stays highlighted".

Load the reference for the stack. The JS is the same in all of them; only the styles change.

| Stack    | Reference                                        |
| -------- | ------------------------------------------------ |
| CSS      | [references/css.md](references/css.md)           |
| Tailwind | [references/tailwind.md](references/tailwind.md) |

## Where focus goes

| Situation                        | Destination                                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Opening a modal                  | The first useful element. If the action is destructive, the safe button (Cancel), so a repeated Enter deletes nothing. |
| Closing a modal, menu or popover | The element that opened it; if it is gone, the place the next task starts.                                             |
| Changing views in an SPA         | The new view's heading, with `tabindex="-1"`, and update `document.title`.                                             |
| Deleting from a list             | The next item; if none, the previous one; if the list is now empty, its heading. Announce it with `aria-live`.         |
| Jumping to the content           | The start of the content (see "Skip link": do not make the whole `<main>` focusable).                                  |

## Modals

Prefer `<dialog>` with `showModal()`: it traps focus, makes the background inert, closes with Esc, focuses the `autofocus` element and returns focus on close. A custom overlay needs `role="dialog"`, `aria-modal="true"`, `inert` on the background, initial focus and a manual return.

Let the browser decide whether the returned focus shows. It can show a ring after a mouse close: Chromium, Firefox and WebKit did in our tests when the dialog had been opened with the keyboard, and WebKit also did with a native `<dialog>` opened with the mouse. Do not hide it with a script that remembers the last pointer event: someone can click with one device and continue with another, and assistive technology can close the dialog with no pointer or key event at all, so the script can remove focus from a person who needs it. If the ring shows after every mouse close in every browser, look for a `:focus` rule or a class that should be `:focus-visible`.

## View changes

Many SPA routers do not move focus on their own. Check with Tab before calling it done. The heading is not a control: no mark with the mouse, a discreet mark with the keyboard.

## Skip link (2.4.1)

The first focusable element, hidden until it receives focus.

- Never `display: none` or `visibility: hidden`: they cannot receive focus. Move it out of view.
- Use `:focus`, not `:focus-visible`: it is only reachable by keyboard and must always show.
- Design it like a system button; it is the first thing a keyboard user sees.
- With a sticky header, the target ends up underneath: apply `focus-not-obscured`.

### Do not leave a large container focusable

The old advice was a permanent `tabindex="-1"` on `<main>` so the skip link could focus it. That has a cost. A click on non-focusable content focuses the nearest focusable ancestor, so a permanent `tabindex="-1"` makes the whole container take focus whenever someone clicks inside it. What the next Tab does then depends on the browser. In Chromium it goes to the first focusable element inside the clicked container (Shift+Tab leaves the container backwards) instead of continuing from the click. Firefox and WebKit continue from the click point. The bigger the container (`<main>`, a wrapper `<div>`, a whole section), the more clicks it affects. Nested regions with `tabindex="-1"`, such as code panels, have the same problem.

Rules:

1. Do not leave a permanent `tabindex="-1"` on `<main>`, wrappers or sections that people click inside.
2. Make such a container focusable only for programmatic focus, such as a skip link or a fragment jump, and remove the `tabindex` on blur and on pointer interaction (a `pointerdown` inside it), so a later click cannot focus it. Restore it before the next programmatic jump.
3. A plain `href="#content"` link needs no focusable target to be useful: per the HTML standard, following a fragment sets the sequential focus navigation starting point to the target, so the next Tab continues from there in browsers that implement it.
4. `tabindex="-1"` is for small, deliberate targets: a heading, a status message, a dialog title.
5. Keep a no-JavaScript path: a skip link that is a plain fragment link works without scripts.
6. Test it in several engines: click on text inside the content, then press Tab and Shift+Tab. Focus should continue from where you clicked, not from the first focusable element of the container.

## Scrollable regions (2.1.1)

A wide table, a code block or a fixed-height panel only scrolls with the keyboard if it can receive focus. Some browsers (Chrome 130+, Firefox) make them keyboard-focusable on their own when nothing focusable is inside, but do not rely on that. What works everywhere: `tabindex="0"`, `role="region"`, an accessible name and a ring that the scroll itself cannot clip (outside, with `outline-offset`).

## tabindex

- `0`: joins the natural order. For custom controls and scrollable regions. Not for text.
- `-1`: focusable only by script. For headings, status messages and inactive members of a composite component. Not for large containers.
- Positive: never. Fix the DOM order instead.

### Do not make text focusable for screen readers

Tab moves through controls, not content. Hearing only links and buttons while tabbing is expected, not a bug. Screen readers read everything else with their own commands: in Narrator's scan mode, NVDA's browse mode and JAWS with the virtual cursor, the down arrow moves through the text and `H` jumps between headings. In a text field those keys go to the field instead.

`tabindex="0"` on paragraphs, headings or non-interactive cards does not help those users, who can already read them, and gives every keyboard user stops where nothing can be done. This is about permanent Tab stops: a heading can still take `tabindex="-1"` to receive focus from a script, and a scrollable region still needs `0`. To help people find their way:

- Use real headings in order, landmarks, and sections named by their heading.
- Write link and button text that makes sense out of context, because someone tabbing hears it without the paragraph before it.
- Connect help and error text to its field with `aria-describedby`, so it is announced when the field receives focus.
- Test with both: Tab for the controls, the reading commands for the content.

## Check

- [ ] When a modal, menu or popover closes, focus returns to the trigger, or to a logical place if the trigger is gone.
- [ ] A destructive dialog opens on the safe button.
- [ ] When the view changes, focus goes to the new heading and `document.title` changes.
- [ ] When something is deleted, focus goes to the next item, the previous one or the heading, and it is announced.
- [ ] Blocks repeated across pages can be skipped. If it is with a skip link, it shows when it receives focus.
- [ ] Clicking inside the content and pressing Tab continues from the click (no permanent `tabindex` on a large container).
- [ ] Every scrollable region can be focused and has a name.
- [ ] No paragraph, heading or other static text has `tabindex="0"`.
