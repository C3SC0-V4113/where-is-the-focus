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

## Text that is transparent on purpose

An effect that paints text through its background (`color: transparent` plus `background-clip: text`) loses the background in forced colors and the text with it. Restore both.

```css
@supports (background: linear-gradient(#000 0 0) text) {
  a {
    color: transparent;
    /* … the text-clipped background layers; see focus-creative, pattern 5 */
  }
}
@media (forced-colors: active) {
  a {
    background: none;
    color: LinkText;
  }
}
```

Put the `forced-colors` block after the `@supports` block, or raise its specificity, so it wins the cascade. The guard in the `@supports` block is covered in `focus-creative`.

## Quick comparison

| Indicator                                       | Normal mode | `forced-colors: active`             |
| ----------------------------------------------- | ----------- | ----------------------------------- |
| `outline: none` + `box-shadow`                  | Visible     | **Disappears**                      |
| `outline: 2px solid transparent` + `box-shadow` | Visible     | Visible (the system paints it)      |
| `outline: none` + background change             | Visible     | **Disappears**                      |
| `color: transparent` + `background-clip: text`  | Visible     | **Text disappears** unless restored |
