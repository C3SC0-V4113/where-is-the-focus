# Focus indicator · shadcn/ui

shadcn/ui components draw focus with the `--ring` token. Three problems come up often:

1. In the neutral theme, `--ring` is `oklch(0.708 0 0)`, a light gray that gives about 2.6:1 on white. That is under the 3:1 of 1.4.11.
2. Several components apply it with transparency (`ring-ring/50`), which lowers the contrast further.
3. Several components ship `transition-all`, which animates the ring in (see below).

There are two routes. **Choose one.** Section 2 edits the components you own (recommended); section 3 leaves them untouched and overrides them with a global rule. The token (section 1) is needed by both.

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

## 2. Edit the components (recommended)

shadcn components are code you own: they are copied into your project so you can change them. Editing them puts the fix where the element is defined, so someone reading `button.tsx` sees the focus classes, and the component keeps working if it moves to another project. The cost is updates: after `shadcn add --overwrite` or a CLI update, review the diff and keep your focus classes. Everything below uses standard Tailwind v4 classes plus one small `focus-ring` utility defined here.

```css
/* route A: globals.css */
@utility focus-ring {
  outline: 2px solid transparent; /* forced colors repaint it */
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
}

/* One layered rule gives every focusable element the ring. Components only remove what competes with it. */
@layer base {
  :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
    @apply focus-ring;
  }
}
```

The rule lives in `@layer base`, so any utility class on a component beats it. That is the whole job of the edits below: **remove the classes that replace or erase the ring, and nothing else.** Typical culprits are `outline-none`, `focus-visible:ring-3`, `ring-ring/50` (translucent), `transition-all` (animates the ring in), a `shadow-*` that applies to the focused state, and `aria-invalid:ring-*`.

### Button

Remove `outline-none`, `focus-visible:ring-3`, `focus-visible:ring-ring/50`. Replace `transition-all` with `transition-colors`. Keep `focus-visible:border-ring` if you like the border change.

```html
<!-- focus-case: button -->
<button
  id="button"
  data-slot="button"
  class="inline-flex h-8 items-center rounded-lg border border-transparent bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors select-none focus-visible:border-ring"
>
  Save
</button>
```

### A control with an invalid state

`aria-invalid:ring-3` sets the same `box-shadow` as the focus ring, so an invalid field would lose its focus ring. Scope the invalid ring to the unfocused state with `not-focus-visible:`. The red border stays; focus draws the ring on top.

```html
<!-- focus-case: invalid -->
<input
  id="invalid"
  data-slot="input"
  aria-invalid="true"
  class="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors focus-visible:border-ring aria-invalid:border-destructive aria-invalid:not-focus-visible:ring-3 aria-invalid:not-focus-visible:ring-destructive/20"
/>
```

### Tabs trigger

Remove the trigger's own `focus-visible:ring-*` and `focus-visible:outline-*` classes and replace `transition-all` with `transition-colors`. The active tab usually has `data-active:shadow-sm` (or `data-[state=active]:shadow-sm`), which would replace the ring on the active tab, so apply it only when not focused.

```html
<!-- focus-case: tab -->
<button
  id="tab"
  data-slot="tabs-trigger"
  data-active
  role="tab"
  class="relative inline-flex h-8 items-center justify-center rounded-md border border-transparent px-1.5 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:border-ring data-active:bg-background data-active:text-foreground data-active:not-focus-visible:shadow-sm"
>
  Overview
</button>
```

### Slider thumb

Focus lands on the visually hidden `<input>` inside the thumb, not on the thumb, so the thumb draws the ring with `has-[:focus-visible]`. Remove `focus-visible:ring-3`, `focus-visible:outline-hidden`, `ring-ring/50`, `hover:ring-3` and `active:ring-3` (a hover or press ring would replace the focus ring), and `transition-[color,box-shadow]`. In forced colors say the outline explicitly with `Highlight`.

```html
<!-- focus-case: slider -->
<div
  id="slider"
  data-slot="slider-thumb"
  class="relative block size-3 shrink-0 rounded-full border border-ring bg-white transition-colors select-none after:absolute after:-inset-2 not-forced-colors:has-[:focus-visible]:focus-ring forced-colors:has-[:focus-visible]:outline-3 forced-colors:has-[:focus-visible]:outline-offset-2 forced-colors:has-[:focus-visible]:outline-[Highlight] forced-colors:has-[:focus-visible]:outline-solid"
>
  <input id="slider-input" type="range" class="sr-only" />
</div>
```

### Menu items and options

Menu items and select options take focus while they sit inside a clipping panel, so draw the ring inside the item. Their default highlight (`focus:bg-accent`, about 1.1:1 on white) is not an indicator by itself. Remove `outline-hidden`: it paints a system outline on the item at rest in forced colors, and the focused item could not be told apart. The `focus-ring` rule then supplies the transparent outline that forced colors repaint, and `inset-ring` replaces the outer ring.

```html
<!-- focus-case: menu-item -->
<div role="menu" class="bg-white">
  <div
    id="menu-item"
    data-slot="dropdown-menu-item"
    role="menuitem"
    tabindex="-1"
    class="relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm select-none focus:bg-accent focus:text-accent-foreground focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus-visible:-outline-offset-2"
  >
    Profile
  </div>
</div>
```

The same classes work for select items, combobox options and menubar triggers.

### Forced colors

In Windows high contrast mode shadows are dropped, so the ring itself disappears. Every case above keeps working because the focused element gets `outline: 2px solid transparent`, which forced colors repaint in a system color. Two things break it: `outline-none` next to `focus-visible:ring-*` (the component draws nothing in forced colors) and a bare `outline-hidden` on a control that can be focused by arrow keys (it paints at rest). Search for them after every update:

```bash
grep -rn "outline-none\|outline-hidden\|transition-all\|ring-ring/" components/ui
```

### Tailwind v3

- `@utility` does not exist: define `.focus-ring` inside `@layer components`, and write the shadow with channels, `hsl(var(--background))` and `hsl(var(--ring))`, when the tokens are channels (`--background: 0 0% 100%`). A bare `var(--background)` makes the shadow invalid and focus disappears.
- `outline-hidden` is called `outline-none` in v3 (it already leaves a transparent outline); there is no `outline-solid`.
- `inset-ring-*` and `not-focus-visible:` do not exist. Write the inner ring as `focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--ring))]` and the unfocused invalid ring as `[&:not(:focus-visible)]:aria-invalid:ring-3`.
- v3 has no `not-forced-colors:` variant: use `[@media(forced-colors:none)]:` or leave the ring on in both modes, since the transparent outline already shows in forced colors.
- Write `@layer base` rules in the same stylesheet as `@tailwind base`. Not tested with a real v3 build.

## 3. Alternative: one global rule, without editing the components (Tailwind v4)

Use this route when you do not want to edit `components/ui/`, or you update components often through the CLI. Do not use it together with section 2. Put this in the project's global stylesheet, outside any `@layer`. It targets the components by `data-slot` (current shadcn components set one; older copies may not, so the rule also lists the plain elements) and by `:focus-visible`. It replaces their ring with an opaque double ring, keeps a transparent outline for forced colors and turns off the transition. Four short blocks, each with one job:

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

### Tailwind v3 (global rule)

The rule above is written for Tailwind v4. In a v3 project:

- Theme tokens are usually channels (`--background: 0 0% 100%`), so use `hsl(var(--background))` and `hsl(var(--ring))` in the shadow. A bare `var(--background)` makes the shadow invalid and focus disappears.
- v3 utilities are not in native layers: write the rule after `@tailwind utilities` so it wins by order and specificity.
- The `oklch()` token values in section 1 do not apply; set `--ring` in the same channel format as the rest of your theme.
- Not tested with a real v3 build.

## Choose one route

|                                      | 2. Edit the components                   | 3. Global rule                          |
| ------------------------------------ | ---------------------------------------- | --------------------------------------- |
| Where the fix lives                  | In each component's classes              | One unlayered stylesheet rule           |
| After `shadcn add` or an update      | Review the diff, keep your focus classes | Nothing to do                           |
| Visible where the element is defined | Yes                                      | No, it overrides the classes            |
| What it needs                        | Plain classes and one layered rule       | `:has()` and a list of slots to exclude |

**Mixing them does not work well.** The global rule is unlayered, so it beats the classes you edited: your menu item's inner ring becomes the rule's inner ring and your changes look ignored, while the opt-out `data-focus` skips the rule but not the component classes. Pick one route per project; if you switch, delete the other's CSS.

## `transition-all` animates the ring

The shadcn CLI adds several components with `transition-all` (button, badge, toggle, tabs, accordion and switch, as the CLI first added them). `all` includes `box-shadow` and the outline, so a ring fades in instead of appearing at once. Route 2 replaces it with `transition-colors`. Route 3 fixes it for the focused state with `transition: none` (the exit still animates). After a CLI update, search `components/ui/` for `transition-all` again.

## One component, one pattern

For a single component that should use a creative pattern, pass the pattern through `className` (see `focus-creative`). With route 2, add `focus-visible:shadow-none` (or the classes that cancel the base rule's ring) next to the pattern. With route 3, add `data-focus="custom" focus-visible:ring-0 focus-visible:transition-none`. A one-off does not justify editing the shared component file.

## What to check in a shadcn project

- Measure `--ring` against `--background`, `--card`, `--popover` and `--primary`, in light and dark.
- Search `components/ui/` for `outline-none`, `ring-ring/` and `transition-all`: route 2 removes them, route 3 covers them without editing.
- Route 2: confirm the `focus-ring` rule is in `@layer base` and no component class replaces it. Route 3: confirm the global rule is outside any `@layer`. Either way a focused control must show an outline in forced colors.
- Radix-based components already manage focus for dialogs and menus; do not duplicate that logic.
- If a component draws its own indicator outside the control, check it against an open neighbor (accordion panel, next card).
