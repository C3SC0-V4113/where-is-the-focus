---
name: focus-composite
description: 'Keyboard navigation inside composite components (tabs, menus, toolbars, listbox, combobox) with roving tabindex or aria-activedescendant, and the focus style each technique needs. Use it when building or reviewing arrow-key widgets, or when an option has no visible focus.'
license: MIT
---

# Composite components

In tabs, menus, toolbars, option groups, grids and carousels, Tab does not visit every option: it enters the component and leaves it. Inside, arrow keys navigate. A twelve-option menu costs one keypress, not twelve.

There are two techniques, and each needs a different focus style.

Load the reference for the stack:

| Stack    | Reference                                        |
| -------- | ------------------------------------------------ |
| CSS      | [references/css.md](references/css.md)           |
| Tailwind | [references/tailwind.md](references/tailwind.md) |

Criteria: 2.1.1 Keyboard (A), 2.4.3 Focus Order (A), 2.4.7 Focus Visible (AA).

## Which one to use

| Technique                                    | When                                                                   | Focus style                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Roving tabindex**: real focus moves        | Tabs, toolbars, menus, radio groups                                    | A normal `:focus-visible` on the element                                           |
| **`aria-activedescendant`**: focus stays put | Focus must stay in a field: combobox, search with suggestions, listbox | **Virtual** focus: you draw it, because `:focus-visible` never reaches the options |

## Roving tabindex

- Only one element has `tabindex="0"`; the rest have `-1`.
- Arrows move that 0 and the focus. Home and End go to the ends.
- Another Tab leaves the component (in tabs, into the panel).
- On re-entry, focus lands on the last active element.
- Wrap around at the ends unless the pattern says otherwise.
- Prefer a tab list that wraps. If it has to scroll sideways, leave room for the ring or draw it inside, and keep the focused tab in view: a clipped ring hides which tab has focus (see `focus-not-obscured`).
- Tab panels that contain no focusable content take `tabindex="0"` so the keyboard can reach the text; panels with a focusable first element do not need it.

## aria-activedescendant

- The container (or the field) has real focus and `aria-activedescendant` points to the `id` of the active option.
- The active option is marked with a class or a data attribute, and its style depends on the container having `:focus-visible`.
- That virtual focus needs its own `outline` under `forced-colors` (see `focus-forced-colors`).

## Keys

The exact keys for each component are in the W3C ARIA Authoring Practices Guide (APG). The minimum: arrows to move, Home and End, Enter or Space to activate, Esc to close a menu or popup. In right-to-left layouts, swap the meaning of Left and Right for horizontal widgets.

## Check

- [ ] Each composite component takes a single Tab stop.
- [ ] Arrows walk the options and focus is visible on each.
- [ ] With `aria-activedescendant`, the active option has its own style and a `forced-colors` rule.
- [ ] There are no positive `tabindex` values.
- [ ] No ancestor's `overflow` clips the ring of the first and last member.
