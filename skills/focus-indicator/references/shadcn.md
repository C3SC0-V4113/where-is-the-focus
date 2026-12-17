# Focus indicator · shadcn/ui

shadcn/ui components draw focus with the `--ring` token. Two problems come up often:

1. In the neutral theme, `--ring` is `oklch(0.708 0 0)`, a light gray that gives about 2.6:1 on white. That is under the 3:1 of 1.4.11.
2. Several components apply it with transparency (`ring-ring/50`), which lowers the contrast further.

## Fix it in the token

```css
/* globals.css */
:root {
  --ring: oklch(0.47 0.25 266); /* well above 4.5:1 on white */
}
.dark {
  --ring: oklch(0.78 0.11 272);
}
```

Changing the token fixes every component at once. It is the preferred fix over editing each component.

## An opaque, double ring on one component

```tsx
<Button className="focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-hidden">
  Save changes
</Button>
```

If you would rather change it at the source, edit the base variant in `components/ui/button.tsx` (and in `input.tsx`, `select.tsx`, `checkbox.tsx`, and so on) and replace `ring-ring/50` with `ring-ring`.

## A global ring instead of per-component classes

Instead of repeating the ring on every component, define it once as a utility and apply it to every focusable element in the base layer:

```css
@utility focus-ring {
  outline: 2px solid transparent;
  outline-offset: 2px;
  box-shadow:
    0 0 0 2px var(--background),
    0 0 0 5px var(--ring);
}

@layer base {
  :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
    @apply focus-ring;
  }
}
```

Then remove `outline-none` and `ring-ring/50` from the components so they do not fight the global rule. Where a component draws its own indicator (corners, a frame), cancel the shadow on that component (`focus-visible:shadow-none`) and keep the transparent outline.

## What to check in a shadcn project

- Measure `--ring` against `--background`, `--card`, `--popover` and `--primary`, in light and dark.
- Search for `ring-ring/` and any other ring with opacity in `components/ui/`.
- Confirm there is `outline-hidden` (not `outline-none`) under every `ring-*`. See `focus-forced-colors`.
- Radix-based components already manage focus for dialogs and menus; do not duplicate that logic.
- If a component draws its own indicator outside the control, check it against an open neighbor (accordion panel, next card).
