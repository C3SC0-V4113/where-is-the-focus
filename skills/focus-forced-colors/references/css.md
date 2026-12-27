# Focus in high contrast mode · CSS

## A transparent outline under the shadow

```css
.btn:focus-visible {
  outline: 2px solid transparent; /* invisible, but Windows paints it */
  outline-offset: 2px;
  box-shadow:
    0 0 0 3px var(--focus-gap),
    0 0 0 6px var(--focus-color);
}
```

## Reinforce with a system color

```css
@media (forced-colors: active) {
  :focus-visible {
    outline: 3px solid Highlight;
  }
}
```

## Focus built from a fill or a pseudo-element

```css
.menu button:focus-visible {
  outline: 2px solid transparent;
  background: color-mix(in srgb, var(--focus-color) 16%, white);
}

.card:focus-visible {
  outline: 2px solid transparent;
}
.card:focus-visible::before {
  opacity: 1;
} /* decoration: in high contrast only the outline remains */
```

## Virtual focus

```css
.listbox:focus-visible .is-active {
  background: color-mix(in srgb, var(--focus-color) 16%, white);
  box-shadow: inset 0 0 0 2px var(--focus-color);
}
@media (forced-colors: active) {
  .listbox:focus-visible .is-active {
    outline: 2px solid Highlight;
  }
}
```

## Selected states, tracks and spare borders

```css
@media (forced-colors: active) {
  .radio[aria-checked='true'] .dot,
  .slider-range,
  .progress-fill {
    background: Highlight;
  }
  .tab[aria-selected='true'] {
    forced-color-adjust: none; /* or Chromium hides the text behind a Canvas plate */
    background: Highlight;
    color: HighlightText;
    box-shadow: none;
  }
  .tab:focus-visible {
    outline: 3px solid Highlight; /* a transparent outline stays transparent with the opt-out */
    outline-offset: 2px;
  }
  /* An outline does not change the size of a thin track. */
  .slider-track,
  .progress-track {
    outline: 1px solid CanvasText;
  }
  /* A transparent border would be painted next to the divider. Use the surface's own color. */
  .accordion-trigger {
    border-color: Canvas;
  }
}
```

When the active tab also has focus, keep an `outline-offset` of at least 2px. The fill and the outline are both `Highlight`, and without the gap they merge.

## Text that is transparent on purpose

An effect that paints text through its background (`color: transparent` plus `background-clip: text`) loses the background in forced colors and the text with it. Restore both.

```css
@supports (background: linear-gradient(#000 0 0) text) {
  a {
    color: transparent;
    /* … the text-clipped background layers; your own effect */
  }
}
@media (forced-colors: active) {
  a {
    background: none;
    color: LinkText;
  }
}
```

Put the `forced-colors` block after the `@supports` block, or raise its specificity, so it wins the cascade. Guard the exact syntax your effect uses (see the `focus-creative` checklist).

## Quick comparison

| Indicator                                       | Normal mode | `forced-colors: active`             |
| ----------------------------------------------- | ----------- | ----------------------------------- |
| `outline: none` + `box-shadow`                  | Visible     | **Disappears**                      |
| `outline: 2px solid transparent` + `box-shadow` | Visible     | Visible (the system paints it)      |
| `outline: none` + background change             | Visible     | **Disappears**                      |
| `color: transparent` + `background-clip: text`  | Visible     | **Text disappears** unless restored |
| Selected state shown only by a background       | Visible     | **Looks unselected**                |
