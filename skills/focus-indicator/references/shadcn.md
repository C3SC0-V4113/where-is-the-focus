# Focus indicator · shadcn/ui

shadcn/ui components draw focus with the `--ring` token. Fix focus without editing `components/ui/`: the components stay as the CLI delivers them, so `shadcn add` and updates never erase the fix. Three problems come up often:

1. In the neutral theme, `--ring` is `oklch(0.708 0 0)`, a light gray that gives about 2.6:1 on white. That is under the 3:1 of 1.4.11.
2. Several components apply it with transparency (`ring-ring/50`), which lowers the contrast further.
3. Several components ship `transition-all`, which animates the ring in (see below).

## 1. Fix it in the token

```css
/* globals.css */
:root {
  --ring: oklch(0.47 0.25 266); /* well above 4.5:1 on white */
}
.dark {
  --ring: oklch(0.78 0.11 272);
}
```

Changing the token fixes the color of every component at once.

## 2. One global rule for the primitives (Tailwind v4)

Put this in the project's global stylesheet, outside any `@layer`. It targets the components by `data-slot` (current shadcn components set one; older copies may not, so the rule also lists the plain elements) and by `:focus-visible`. It replaces their ring with an opaque double ring, keeps a transparent outline for forced colors and turns off the transition. Four short blocks, each with one job:

```css
/* globals.css, outside any @layer */

/* 1. Main ring: the focused control draws it. */
:where(a, button, input, select, textarea, summary, [tabindex], [data-slot]):not(
    [data-focus],
    [data-slot='input-group-control'],
    [data-slot='command-input'],
    [data-slot='combobox-chip-input'],
    [data-slot='slider-thumb'] *,
    [data-slot='dialog-content'],
    [data-slot='alert-dialog-content'],
    [data-slot='sheet-content'],
    [data-slot='drawer-content'],
    [data-slot='popover-content'],
    [data-slot='hover-card-content'],
    [data-slot='dropdown-menu-content'],
    [data-slot='context-menu-content'],
    [data-slot='menubar-content'],
    [data-slot='select-content'],
    [data-slot='combobox-content'],
    [role='dialog'],
    [role='alertdialog'],
    [role='menu'],
    [role^='menuitem'],
    [role='option']
  ):focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
  transition: none;
}

/* 2. Parent ring: focus is on an inner element, so the parent draws it.
   Its own rule, so a browser without :has() still gets block 1. */
:where([data-slot='input-group'], [data-slot='combobox-chips']):not([data-focus]):has(
    [data-slot='input-group-control']:focus-visible,
    [data-slot='command-input']:focus-visible,
    [data-slot='combobox-chip-input']:focus-visible
  ),
:where([data-slot='slider-thumb']):not([data-focus]):has(:focus-visible) {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
  transition: none;
}

/* 3. Menu items, options and menubar triggers: an inner ring, so the menu clips nothing. */
:where([role^='menuitem'], [role='option']):not([data-focus]):focus-visible {
  outline: 2px solid transparent;
  outline-offset: -2px;
  box-shadow: inset 0 0 0 2px var(--ring);
  transition: none;
}

/* 4. Forced colors: these items carry an outline at rest, so make the focused one different. */
@media (forced-colors: active) {
  :where([role^='menuitem'], [role='option']):not([data-focus]):focus-visible {
    outline: 3px solid Highlight;
  }
}
```

- **The rule must be outside any `@layer`.** Tailwind v4 puts every utility (`outline-none`, `focus-visible:ring-3`, `ring-ring/50`, `transition-all`) in `@layer utilities`, and unlayered CSS beats every layer whatever the specificity; inside `@layer base` the same rule loses to all of them. Checked in a real browser against the shadcn button's classes: in `@layer base` the focused button kept `outline-style: none`, a faint ring and `transition-property: all`; unlayered it got the transparent outline, the double ring and no transition.
- **One ring per control, on the right element.** An input group's inner input, the command input and the combobox chip input set their own ring off because the group draws it; a Base UI slider focuses a visually hidden input inside the thumb. Block 2 puts the ring on the group, the chips box or the thumb, only when focus is on those inner elements (a button inside the group keeps its own ring, and the group stays quiet). `:has()` is Baseline since 2023.
- **Menu items, options and menubar triggers get an inner ring (block 3).** Their default highlight (`focus:bg-accent`, about 1.1:1 on white) is not a focus indicator, and a menubar trigger has none at all. The ring stays inside the item, so nothing is clipped or overlaps a neighbor. The menu container itself is not ringed.
- **Overlay panels are left out, by explicit slot or role.** Dialog, sheet, popover and menu content can take focus itself, and a ring around the whole panel helps nobody. Do not exclude by a pattern such as `[data-slot$='-content']`: it also matches `tabs-content`, a focusable tab panel that ships with `outline-none` and would lose its only focus indicator. Do not exclude a bare `[role='listbox']` either: a listbox that is a real page control would show nothing. When a dialog opens, move initial focus to its first control or heading; if the panel itself has to keep focus (long text that scrolls), give it an inner ring of its own.
- **Opt out one component** that draws its own indicator (corners, a frame, a fill): add `data-focus="custom"` and also `focus-visible:ring-0 focus-visible:transition-none` to its `className`. The attribute leaves every block above, including the group's; the component's own `focus-visible:ring-3 ring-ring/50` and `transition-all` stay, and would still draw a faint ring and animate the new pattern.
- **What changes for the control.** `transition: none` also stops hover color transitions while the control is focused. The ring replaces the red invalid ring, so keep the red border for `aria-invalid`.

Tested on static markup built from the registry's class strings (button, input group with an inner button, command input, combobox chips, slider thumb, menubar trigger, menu item, select option, tab panel, dialog panel, opt-out) in Chromium, Firefox and WebKit, with forced colors in Chromium; not tested with the running Radix or Base UI components.

Check these components after installing the rule: input group, command, combobox, slider, dialog, popover, menubar, dropdown and select items, tabs, accordion, checkbox, radio and switch. A checkbox inside a choice-card field label gets this ring while the card shows its own 50% ring (the registry turns the inner ring off there on purpose): pick one indicator, usually by opting the checkbox out.

### Tailwind v3

The rule above is written for Tailwind v4. In a v3 project:

- Theme tokens are usually channels (`--background: 0 0% 100%`), so use `hsl(var(--background))` and `hsl(var(--ring))` in the shadow. A bare `var(--background)` makes the shadow invalid and focus disappears.
- v3 utilities are not in native layers: write the rule after `@tailwind utilities` so it wins by order and specificity.
- The `oklch()` token values in section 1 do not apply; set `--ring` in the same channel format as the rest of your theme.
- Not tested with a real v3 build.

## Fallback: edit the components you own

If the team owns its copy of `components/ui/` and prefers it, replace `ring-ring/50` with `ring-ring`, `outline-none` with `outline-hidden` and `transition-all` with `transition-colors` in the base variants (`button.tsx`, `input.tsx`, `select.tsx`, `checkbox.tsx`, and so on). The cost: `shadcn add` or an update overwrites those edits or needs a manual merge, and every new component arrives with the problem again. Prefer the token and the global rule.

## `transition-all` animates the ring

The shadcn CLI adds several components with `transition-all` (button, badge, toggle, tabs, accordion and switch, as the CLI first added them). `all` includes `box-shadow` and the outline, so a ring fades in instead of appearing at once. The global rule above already fixes it for the focused state (the exit still animates). After a CLI update, search `components/ui/` for `transition-all` again only if you edit the components.

## One component, one pattern

For a single component that should use a creative pattern, pass the pattern through `className` and add `data-focus="custom" focus-visible:ring-0 focus-visible:transition-none` (see `focus-creative`). Do not edit the component file for a one-off.

## What to check in a shadcn project

- Measure `--ring` against `--background`, `--card`, `--popover` and `--primary`, in light and dark.
- Search `components/ui/` for `ring-ring/` and `transition-all`: the global rule covers them without editing.
- Confirm the global rule is outside any `@layer`, and that a control with `outline-none` still shows the transparent outline in forced colors.
- Radix-based components already manage focus for dialogs and menus; do not duplicate that logic.
- If a component draws its own indicator outside the control, check it against an open neighbor (accordion panel, next card).
