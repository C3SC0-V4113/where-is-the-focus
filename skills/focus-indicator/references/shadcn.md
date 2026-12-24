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

## 2. One global rule for the primitives

Put one rule in the project's global stylesheet. It targets the components by `data-slot` (every shadcn primitive sets one) and by `:focus-visible`, replaces their ring with an opaque double ring, keeps a transparent outline for forced colors and turns off the transition:

```css
/* globals.css, outside any @layer */
:where(a, button, input, select, textarea, summary, [tabindex], [data-slot]):not(
    [data-focus]
  ):focus-visible {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
  transition: none;
}
```

**The rule must be outside any `@layer`.** Tailwind v4 puts every utility (`outline-none`, `focus-visible:ring-3`, `ring-ring/50`, `transition-all`) in `@layer utilities`, and unlayered CSS beats every layer whatever the specificity; inside `@layer base` the same rule loses to all of them. Checked in a real browser against the shadcn button's classes: in `@layer base` the focused button kept `outline-style: none`, a faint ring and `transition-property: all`; unlayered it got the transparent outline, the double ring and no transition.

`transition: none` here is the first-frame rule: the ring appears whole at once, and only leaving may animate. A component that draws its own indicator (corners, a frame, a fill) opts out with `data-focus="custom"` and keeps its own rules. Because this rule outranks utilities, a `focus-visible:ring-0` in `className` does not cancel it; use the attribute.

## Fallback: edit the components you own

If the team owns its copy of `components/ui/` and prefers it, replace `ring-ring/50` with `ring-ring`, `outline-none` with `outline-hidden` and `transition-all` with `transition-colors` in the base variants (`button.tsx`, `input.tsx`, `select.tsx`, `checkbox.tsx`, and so on). The cost: `shadcn add` or an update overwrites those edits or needs a manual merge, and every new component arrives with the problem again. Prefer the token and the global rule.

## `transition-all` animates the ring

The shadcn CLI adds several components with `transition-all` (button, badge, toggle, tabs, accordion and switch, as the CLI first added them). `all` includes `box-shadow` and the outline, so a ring fades in instead of appearing at once. The global rule above already fixes it for the focused state. After a CLI update, search `components/ui/` for `transition-all` again only if you edit the components.

## One component, one pattern

For a single component that should use a creative pattern, pass it through `className` and `data-focus="custom"` (see `focus-creative`). Do not edit the component file for a one-off.

## What to check in a shadcn project

- Measure `--ring` against `--background`, `--card`, `--popover` and `--primary`, in light and dark.
- Search `components/ui/` for `ring-ring/` and `transition-all`: the global rule covers them without editing.
- Confirm the global rule is outside any `@layer`, and that a control with `outline-none` still shows the transparent outline in forced colors.
- Radix-based components already manage focus for dialogs and menus; do not duplicate that logic.
- If a component draws its own indicator outside the control, check it against an open neighbor (accordion panel, next card).
