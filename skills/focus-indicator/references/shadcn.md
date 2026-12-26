# Focus indicator · shadcn/ui

shadcn/ui components draw focus with the `--ring` token. Three problems come up often:

1. In the neutral theme, `--ring` is `oklch(0.708 0 0)`, a light gray that gives about 2.6:1 on white. That is under the 3:1 of 1.4.11.
2. Several components apply it with transparency (`ring-ring/50`), which lowers the contrast further.
3. Several components ship `transition-all`, which animates the ring in (see below).

There are two routes. **Choose one.** **Route A** edits the components you own (recommended); **Route B** leaves them untouched and overrides them with one global rule. The token (section 1) is needed by both.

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

## 2. Route A: edit the components (recommended)

shadcn components are code you own: they are copied into your project so you can change them. Editing them puts the fix on the element: someone reading `button.tsx` sees `focus-visible:focus-ring` and no competing ring classes. The cost is updates: after `shadcn add --overwrite` or a CLI update, review the diff and keep your focus classes. Everything below is standard Tailwind v4 plus one small `focus-ring` utility defined here.

```css
/* route A: globals.css */
@utility focus-ring {
  outline: 2px solid transparent; /* forced colors repaint it */
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
}

/* A safety net for plain elements (links, summary) that carry no classes of their own. */
@layer base {
  :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
    @apply focus-ring;
  }
}
```

**The ring has to be in the component, not only in `@layer base`.** Every Tailwind utility beats a rule in a layer, and a resting `shadow-xs` or `shadow-sm` also sets `box-shadow`, so it erases a ring that lives only in the base layer. That is the new-york style's outline button, input, textarea, checkbox, radio, switch, select trigger and Radix slider thumb. The variant `focus-visible:focus-ring` sits in the utilities layer and wins over a plain resting shadow, so each focusable component carries it. A shadow behind a `data-*` variant is the exception (step 2).

Do this to every focusable component:

1. **Add** `focus-visible:focus-ring focus-visible:transition-none`. Keep a plain resting `shadow-*`; the variant wins over it. `transition-none` matters: `transition-colors` also animates `outline-color` and `border-color`, which would start the ring half drawn.
2. **Shadows behind a `data-*` variant need `not-focus-visible:`.** Tailwind sorts `data-active:`, `data-[state=active]:` and `data-[state=open]:` after `focus-visible:`, so a shadow written behind them wins over the ring: `data-active:shadow-sm` and `data-[state=active]:shadow-sm` on tabs, `data-active:shadow-none` on line tabs, a call site's `data-[state=open]:shadow-md`. The active tab is where Tab lands, so this is the common case. Write `data-active:not-focus-visible:shadow-sm` (and `data-active:not-focus-visible:shadow-none`). In Tailwind v3: `[&:not(:focus-visible)]:data-[state=active]:shadow-sm`.
3. **Remove** `outline-none`, `outline-hidden`, `focus-visible:ring-*`, `focus-visible:outline-*` and `ring-ring/50`.
4. **Replace** `transition-all`, `transition-[color,box-shadow]` and `transition-shadow` with `transition-colors`. It is only for hover and for leaving; the focused state carries `transition-none`.
5. **Invalid state:** `aria-invalid:ring-*` becomes `aria-invalid:not-focus-visible:ring-*`, so the red ring does not compete with the focus ring (an input group: see its section). The red border stays; `focus-visible:border-ring` loses to `aria-invalid:border-destructive`.

### Button

Nova style: remove `outline-none`, `focus-visible:ring-3`, `focus-visible:ring-ring/50`; replace `transition-all`.

```html
<!-- focus-case: button -->
<button
  id="button"
  data-slot="button"
  class="inline-flex h-8 items-center rounded-lg border border-transparent bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors select-none focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none"
>
  Save
</button>
```

New-york outline button: the same edit, and `shadow-xs` stays.

```html
<!-- focus-case: button-outline -->
<button
  id="button-outline"
  data-slot="button"
  class="inline-flex h-9 items-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs transition-colors hover:bg-accent focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none"
>
  Cancel
</button>
```

### Input, checkbox and other controls with a resting shadow

New-york input, textarea, checkbox, radio, switch and select trigger ship `shadow-xs` and `transition-[color,box-shadow]` (the checkbox `transition-shadow`). Same four steps.

```html
<!-- focus-case: input -->
<input
  id="input"
  data-slot="input"
  class="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-colors focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none"
/>
```

```html
<!-- focus-case: checkbox -->
<button
  id="checkbox"
  data-slot="checkbox"
  role="checkbox"
  aria-checked="false"
  class="peer size-4 shrink-0 rounded-[4px] border border-input shadow-xs transition-colors focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none"
></button>
```

### A control with an invalid state

`aria-invalid:ring-3` writes the same `box-shadow` as the focus ring. Scope it to the unfocused state with `not-focus-visible:`; while focused, the focus ring shows and the border stays red.

```html
<!-- focus-case: invalid -->
<input
  id="invalid"
  data-slot="input"
  aria-invalid="true"
  class="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-base transition-colors focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none aria-invalid:border-destructive aria-invalid:not-focus-visible:ring-3 aria-invalid:not-focus-visible:ring-destructive/20"
/>
```

### Tabs trigger

Remove the trigger's `focus-visible:ring-*` and `focus-visible:outline-*`; replace `transition-all`. The active tab has a shadow behind a data variant (`data-active:shadow-sm` in nova, `data-[state=active]:shadow-sm` in new-york, `data-active:shadow-none` on line tabs), which wins over the ring unless it carries `not-focus-visible:` (step 2). All three need it.

```html
<!-- focus-case: tab -->
<button
  id="tab"
  data-slot="tabs-trigger"
  data-active
  role="tab"
  class="relative inline-flex h-8 items-center justify-center rounded-md border border-transparent px-1.5 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none data-active:bg-background data-active:text-foreground data-active:not-focus-visible:shadow-sm"
>
  Overview
</button>
```

New-york and line tabs, same rule:

```html
<!-- focus-case: tab-new-york -->
<button
  id="tab-new-york"
  data-slot="tabs-trigger"
  data-state="active"
  role="tab"
  class="relative inline-flex h-8 items-center justify-center rounded-md border border-transparent px-2 py-1 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none data-[state=active]:bg-background data-[state=active]:not-focus-visible:shadow-sm"
>
  Overview
</button>
```

```html
<!-- focus-case: tab-line -->
<button
  id="tab-line"
  data-slot="tabs-trigger"
  data-active
  role="tab"
  class="relative inline-flex h-8 items-center justify-center rounded-md border border-transparent bg-transparent px-1.5 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:border-ring focus-visible:focus-ring focus-visible:transition-none data-active:bg-transparent data-active:not-focus-visible:shadow-none"
>
  Overview
</button>
```

### Slider thumb

It depends on the library. **Base UI** (nova) focuses a visually hidden `<input>` inside the thumb, so the thumb draws the ring with `has-[:focus-visible]`. Remove `focus-visible:ring-3`, `focus-visible:outline-hidden`, `ring-ring/50`, `hover:ring-3` and `active:ring-3` (a hover or press ring would replace the focus ring) and `transition-[color,box-shadow]`. In forced colors say the outline explicitly with `Highlight`.

```html
<!-- focus-case: slider -->
<div
  id="slider"
  data-slot="slider-thumb"
  class="relative block size-3 shrink-0 rounded-full border border-ring bg-white transition-colors select-none after:absolute after:-inset-2 has-[:focus-visible]:transition-none not-forced-colors:has-[:focus-visible]:focus-ring forced-colors:has-[:focus-visible]:outline-3 forced-colors:has-[:focus-visible]:outline-offset-2 forced-colors:has-[:focus-visible]:outline-[Highlight] forced-colors:has-[:focus-visible]:outline-solid"
>
  <input id="slider-input" type="range" class="sr-only" />
</div>
```

**Radix** (new-york) puts focus on the thumb itself, so use `focus-visible:`, not `has-[]`. It keeps its resting `shadow-sm`.

```html
<!-- focus-case: slider-radix -->
<div
  id="slider-radix"
  data-slot="slider-thumb"
  role="slider"
  tabindex="0"
  class="block size-4 shrink-0 rounded-full border border-primary bg-white shadow-sm transition-colors focus-visible:focus-ring focus-visible:transition-none"
></div>
```

### Menu items and options

Menu items take focus inside a clipping panel, so draw the ring inside the item. Their default highlight (`focus:bg-accent`, about 1.1:1 on white) is not an indicator by itself. Remove `outline-hidden`: it paints a system outline on the item at rest in forced colors. The explicit transparent outline is what forced colors repaint; `inset-ring` is the visible ring.

```html
<!-- focus-case: menu-item -->
<div role="menu" class="bg-white">
  <div
    id="menu-item"
    data-slot="dropdown-menu-item"
    role="menuitem"
    tabindex="-1"
    class="relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm select-none focus:bg-accent focus:text-accent-foreground focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-transparent"
  >
    Profile
  </div>
</div>
```

The same classes work for select items and menubar triggers. Combobox options are not focused in the DOM (the registry styles them with `data-highlighted`), so `focus-visible:` classes on them do nothing: highlight them with a visible selected state and see `focus-composite` for the `aria-activedescendant` pattern.

### Input group and command

Here focus lands on an inner input, so the group draws the ring and the input must not. In the registry, the group has `has-[[data-slot=input-group-control]:focus-visible]:ring-3 …:ring-ring/50` and the input has `ring-0`. Replace the group's ring classes with the focus ones below, and keep `ring-0` and `outline-none` on the input. A button inside the group keeps its own ring and does not light the group. The registry group also has `has-[[data-slot][aria-invalid=true]]:ring-3` with a 20% red; it would beat the focus ring, so put `not-has-[[data-slot=input-group-control]:focus-visible]:` before `ring-` in those classes: the red ring shows at rest and gives way to the focus ring.

```html
<!-- focus-case: input-group -->
<div
  id="group"
  data-slot="input-group"
  role="group"
  class="relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:focus-ring has-[[data-slot=input-group-control]:focus-visible]:transition-none"
>
  <input
    id="group-input"
    data-slot="input-group-control"
    class="h-8 w-full min-w-0 flex-1 border-0 bg-transparent px-2.5 ring-0 outline-none focus-visible:ring-0"
  />
  <button
    id="group-button"
    class="h-6 px-2 text-sm focus-visible:focus-ring focus-visible:transition-none"
  >
    Go
  </button>
</div>
```

```html
<!-- focus-case: input-group-invalid -->
<div
  id="group-invalid"
  data-slot="input-group"
  role="group"
  class="relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:focus-ring has-[[data-slot=input-group-control]:focus-visible]:transition-none has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:not-has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot][aria-invalid=true]]:not-has-[[data-slot=input-group-control]:focus-visible]:ring-destructive/20"
>
  <input
    id="group-invalid-input"
    data-slot="input-group-control"
    aria-invalid="true"
    class="h-8 w-full min-w-0 flex-1 border-0 bg-transparent px-2.5 ring-0 outline-none focus-visible:ring-0 aria-invalid:ring-0"
  />
</div>
```

Command sits in an input group too, with its own slot. Point the `has-[]` at `command-input`, and cancel the inner input's ring (it has no `ring-0`, so the safety net would draw a second ring):

```html
<!-- focus-case: command -->
<div
  id="command"
  data-slot="input-group"
  role="group"
  class="relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors has-[[data-slot=command-input]:focus-visible]:border-ring has-[[data-slot=command-input]:focus-visible]:focus-ring has-[[data-slot=command-input]:focus-visible]:transition-none"
>
  <input
    id="command-input"
    data-slot="command-input"
    class="w-full bg-transparent px-2.5 text-sm outline-none focus-visible:shadow-none"
  />
</div>
```

### Forced colors

In Windows high contrast mode shadows are dropped, so the ring itself disappears. Every case above keeps working because the focused element gets `outline: 2px solid transparent`, which forced colors repaint in a system color. Two things break it: `outline-none` next to `focus-visible:ring-*` (nothing is drawn in forced colors) and a bare `outline-hidden` on an item that arrow keys focus (it paints at rest). Search for the leftovers after every install or update; the folder is `components/ui` or `src/components/ui`:

```bash
grep -rnE "outline-none|outline-hidden|transition-all|transition-shadow|transition-\[[^]]*shadow|ring-ring/|focus-visible:ring-|shadow-" --include=*.tsx components/ui src/components/ui 2>/dev/null
```

`shadow-*` hits are fine when the same component carries `focus-visible:focus-ring`; the others are not.

### Tailwind v3

- `@utility` does not exist: define `.focus-ring` inside `@layer components`, and write the shadow with channels, `hsl(var(--background))` and `hsl(var(--ring))`, when the tokens are channels (`--background: 0 0% 100%`). A bare `var(--background)` makes the shadow invalid and focus disappears.
- `outline-hidden` is called `outline-none` in v3 (it already leaves a transparent outline); there is no `outline-solid`: use plain `outline` for `outline-style: solid`. There is no `outline-3`: write `outline-[3px]`.
- `inset-ring-*` and `not-focus-visible:` do not exist. Write the inner ring as `focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--ring))]` and the unfocused invalid ring as `[&:not(:focus-visible)]:aria-[invalid=true]:ring-[3px]` (v3 has no `aria-invalid:` variant and no `ring-3`).
- The Route A opt-out `focus-visible:shadow-none!` generates nothing in v3, where important goes in front: `focus-visible:!shadow-none` (a plain `focus-visible:shadow-none` sorts before the ring and loses).
- v3 has no `not-forced-colors:` variant: use `[@media(forced-colors:none)]:` or leave the ring on in both modes, since the transparent outline already shows in forced colors.
- Write `@layer base` rules in the same stylesheet as `@tailwind base`. The v3 class names above were compiled with Tailwind 3.4.17; a full v3 project was not tested.

## 3. Route B: one global rule, without editing the components (Tailwind v4)

Use this route when you do not want to edit `components/ui/`, or you update components often through the CLI. Do not use it together with Route A. Put this in the project's global stylesheet, outside any `@layer`. It targets the components by `data-slot` (current shadcn components set one; older copies may not, so the rule also lists the plain elements) and by `:focus-visible`. It replaces their ring with an opaque double ring, keeps a transparent outline for forced colors and turns off the transition. Four short blocks, each with one job:

```css
/* route B: globals.css, outside any @layer */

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

|                                      | Route A: edit the components                               | Route B: global rule                    |
| ------------------------------------ | ---------------------------------------------------------- | --------------------------------------- |
| Where the fix lives                  | In each component's classes, plus one `focus-ring` utility | One unlayered stylesheet rule           |
| After `shadcn add` or an update      | Review the diff, keep your focus classes                   | Nothing to do                           |
| Visible where the element is defined | Yes, the classes name the ring                             | No, it overrides the classes            |
| What it needs                        | Plain classes and one utility                              | `:has()` and a list of slots to exclude |

**Mixing them does not work well.** The Route B rule is unlayered, so it beats the classes you edited for Route A: your menu item's inner ring becomes the rule's inner ring and your edits look ignored, while the opt-out `data-focus` skips the rule but not the component classes. Pick one route per project; if you switch, delete the other's CSS.

## `transition-all` and its relatives animate the ring

The shadcn CLI adds components with `transition-all` (button, badge, toggle, tabs, accordion and switch in some styles), `transition-[color,box-shadow]` (new-york input, textarea, radio, toggle, select trigger) and `transition-shadow` (new-york checkbox). All three include `box-shadow`, and `transition-colors` includes `outline-color` and `border-color`, so a ring fades in or starts half drawn. Route A uses `transition-colors` for hover and puts `focus-visible:transition-none` on the focused state. Route B turns it off for the focused state with `transition: none` (the exit still animates). After a CLI update, search again with the command in the forced colors section.

## One component, one pattern

For a single component that should use a creative pattern, pass the pattern's classes through `className` (see `focus-creative`).

- **Route A:** the component already carries `focus-visible:focus-ring focus-visible:transition-none`, so the pattern does not fade in. Add `focus-visible:shadow-none!` (v3: `focus-visible:!shadow-none`) next to it to remove the ring. The `!` is needed: `focus-ring` writes three properties, so Tailwind sorts it after `shadow-none` and a plain `focus-visible:shadow-none` loses. A pattern that draws with its own `box-shadow` needs the same, `focus-visible:shadow-[…]!`.
- **Route B:** add `data-focus="custom" focus-visible:ring-0 focus-visible:transition-none`.

A one-off does not justify editing the shared component file.

```html
<!-- focus-case: opt-out -->
<button
  id="opt-out"
  data-slot="button"
  class="inline-flex h-8 items-center rounded-lg border border-transparent bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors focus-visible:bg-ring focus-visible:shadow-none! focus-visible:focus-ring focus-visible:transition-none"
>
  Custom
</button>
```

## What to check in a shadcn project

- Measure `--ring` against `--background`, `--card`, `--popover` and `--primary`, in light and dark.
- Search the components with the command in the forced colors section: Route A removes the hits, Route B covers them without editing.
- Route A: confirm every focusable component carries `focus-visible:focus-ring focus-visible:transition-none`, and that the utility exists in your stylesheet. Route B: confirm the global rule is outside any `@layer`. Either way a focused control must show an outline in forced colors.
- Radix-based components already manage focus for dialogs and menus; do not duplicate that logic.
- If a component draws its own indicator outside the control, check it against an open neighbor (accordion panel, next card).
