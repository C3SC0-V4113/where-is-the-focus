---
name: focus
description: Entry point for focus states. Detects the stack (CSS, Tailwind, shadcn/ui), picks the right focus skill and enforces the rules that never bend. Use it when creating, styling or reviewing focus.
license: MIT
---

# Focus

This skill is the core. It holds no recipes: it identifies the stack and the task, loads the matching skill and enforces a handful of shared rules. Each sibling skill has its own per-stack references, and only the one your project uses gets loaded.

The idea behind all of it: the problem is not focus, it is the generic ring. Nearly every complaint comes from showing it after a mouse click and from never designing it. Both can be fixed without giving up WCAG 2.2.

## 1. Identify the stack

| Signal in the project                                                           | Stack       | Reference each skill loads                                                  |
| ------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| Only `.css`, `.scss`, CSS Modules or `<style>`                                  | CSS         | `references/css.md`                                                         |
| `tailwindcss` in `package.json`, `@import "tailwindcss"` or `@theme` in the CSS | Tailwind v4 | `references/tailwind.md`                                                    |
| `tailwind.config.js` with `@tailwind base;` and no `@import "tailwindcss"`      | Tailwind v3 | `references/tailwind.md`, v3 notes (the full table is in `focus-indicator`) |
| `components.json` or `components/ui/*.tsx` that call `cn(`                      | shadcn/ui   | `references/tailwind.md` and, where it exists, `references/shadcn.md`       |

If the project mixes stacks, write each fix in the language of the file you are touching. Never propose switching stacks to fix focus. State which stack you detected.

## 2. Pick the skill by task

| Task                                                                                                                 | Skill                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Focus should not show after a click, design the ring, contrast, linked images                                        | `focus-indicator`                                                                    |
| Focus vanishes in Windows high contrast mode                                                                         | `focus-forced-colors`                                                                |
| A sticky header, a banner or an `overflow` covers or clips the focus                                                 | `focus-not-obscured`                                                                 |
| Where focus goes when a modal opens or closes, the view changes or an item is deleted; skip link; scrollable regions | `focus-management`                                                                   |
| Tabs, menus, listboxes, toolbars: one Tab stop and arrow keys inside                                                 | `focus-composite`                                                                    |
| The ring does not fit the brand; focus built into the design                                                         | `focus-creative`                                                                     |
| Tokens, a Focus variant in Figma, convincing the team                                                                | `focus-design-system`                                                                |
| Audit a whole screen or component                                                                                    | `focus-review` (user-invoked: `/focus-review`, or `/focus:focus-review` as a plugin) |

Load only the skills the task needs. If one is not installed, say so and carry on with WCAG and the ARIA Authoring Practices: each skill can be installed on its own. Name what you decided without it, so the user can check it or install the skill.

## 3. Rules that never bend

1. **`:focus-visible`, not `:focus`**, on buttons, links and controls. Two exceptions use `:focus`: text fields, where focus after a click shows where you are typing, and the skip link, which only the keyboard reaches and must always show.
2. **Never remove the outline without a replacement.** `outline: none` without a verified indicator fails 2.4.7.
3. **3:1 against what surrounds it** on every background where it appears (1.4.11), in light and dark themes.
4. **A transparent outline under any focus that is not an `outline`** (shadows, rings, fills, pseudo-elements). High contrast mode erases everything else.
5. **Nothing covers it, nothing clips it.** An element entirely hidden behind author content fails 2.4.11. A ring clipped until it can no longer be seen fails 2.4.7. A partly covered element is 2.4.12 (AAA); still aim for the whole ring.
6. **Do not let focus get lost; whether it shows is up to `:focus-visible`** (2.4.3). Closing a modal returns focus to its trigger, or to a logical place if the trigger is gone.
7. **Do not leave a large container focusable** (a permanent `tabindex="-1"` on `<main>` or a wrapper `<div>`). A click inside it focuses the container, and in Chromium the next Tab then goes to the container's first focusable element instead of continuing from the click. See `focus-management`.

## Criteria

| Criterion                            | Level | Asks for                                                                               |
| ------------------------------------ | ----- | -------------------------------------------------------------------------------------- |
| 2.4.7 Focus Visible                  | AA    | A visible indicator on everything operable by keyboard.                                |
| 2.4.11 Focus Not Obscured (Minimum)  | AA    | The focused element is not entirely hidden by author-created content.                  |
| 1.4.11 Non-text Contrast             | AA    | 3:1 between the indicator and the adjacent colors.                                     |
| 2.4.3 Focus Order                    | A     | Focus follows an order that preserves meaning and operability.                         |
| 2.4.12 Focus Not Obscured (Enhanced) | AAA   | Not even a part is covered.                                                            |
| 2.4.13 Focus Appearance              | AAA   | An area of at least a 2 px perimeter and 3:1 between the focused and unfocused states. |

A finding cites an A or AA criterion by number. AAA is a recommendation, never a failure.

## Severity

`HIGH` always: a keyboard-reachable control with no visible indicator, an indicator that disappears under `forced-colors: active`, focus that is entirely covered, focus that falls back to `<body>` after closing or deleting, and, under `forced-colors: active`, text that disappears or a selected state that looks the same as an unselected one. `MEDIUM`: focus is harder to follow (low contrast on one background, a clipped ring), or a track disappears in high contrast while its value is still written as text. `LOW`: isolated polish. Within a level, order by how many places it reaches: a shared token outranks the same symptom in one component.

## Prefer the cheapest fix

1. Remove what is extra (a global `outline: none`, a positive `tabindex`).
2. Use the platform (`:focus-visible`, `<dialog>`, the browser ring with `outline-offset`).
3. Reuse the project's focus token.
4. Correct the value (color, width, offset).
5. Add (a new token, a `forced-colors` rule, focus-management JS).

## Verification

Check what the change can affect, in a browser where you have one. If several lines apply, do them all:

- **Selector or style of the indicator:** reach the control with Tab and click it, in light and dark, and emulate `forced-colors: active` in DevTools (Rendering).
- **Color or token only:** measure the contrast against each surface where it appears, in light and dark. If the color is a fill or a shadow, also emulate `forced-colors: active`.
- **Position, `overflow` or fixed elements:** Tab and Shift+Tab past the edge that covers or clips.
- **Where focus goes:** perform the action itself (open and close, change view, delete, follow the skip link) with the keyboard, then with the mouse.
- **Composite components:** arrows, Home and End inside; Tab and Shift+Tab to enter and leave.

A shared token or a global rule reaches every component, so sample several kinds of control. The complete walkthrough belongs to `focus-review`. Whatever you cannot check is reported as "Not verified", never as resolved.
