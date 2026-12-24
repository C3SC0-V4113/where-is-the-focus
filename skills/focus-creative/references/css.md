# Creative focus · CSS

All of them use `--focus-color` and leave `outline: 2px solid transparent` for high contrast mode. The focused state appears whole on the first frame: the transition lives in the resting rule and the focused rule sets `transition: none`, so only leaving animates.

## 1. Growing line under the field

```css
.field {
  position: relative;
}
.field .bar {
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: var(--focus-color);
  transform: scaleX(0);
  transition: transform 0.25s;
}
.field:focus-within .bar {
  transform: scaleX(1);
  transition: none;
}
.field:focus-within label {
  color: var(--focus-color);
}
.field input:focus {
  outline: 2px solid transparent;
}
```

## 2. Fill with a side bar

```css
input:focus {
  outline: 2px solid transparent;
  border-color: var(--focus-color);
  background: color-mix(in srgb, var(--focus-color) 10%, white);
  box-shadow: inset 5px 0 0 var(--focus-color);
}
```

## 3. Button that inverts

```css
.btn-outline {
  border: 2px solid currentColor;
  background: transparent;
}
.btn-outline:hover {
  background: rgb(0 0 0 / 0.08);
}
.btn-outline:focus-visible {
  outline: 2px solid transparent;
  background: var(--text);
  color: var(--bg);
}
```

## 4. Partial and full underline

```css
nav a {
  position: relative;
}
nav a::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: var(--focus-color);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.2s;
}
nav a:hover::after {
  transform: scaleX(0.35);
}
nav a:focus-visible {
  color: var(--focus-color);
  outline: 2px solid transparent;
}
nav a:focus-visible::after {
  transform: scaleX(1);
  transition: none;
}
```

## 5. Highlighter

Three layers share one `background-size`, so the fill and both text colors sweep in lockstep when the link is released. Focus itself is instant. Never switch the text color on its own: halfway through the sweep it would be light text on an unpainted background. `box-decoration-break: clone` (with the `-webkit-` prefix, the only form WebKit reads) paints every line of a wrapped link as a complete box.

```css
/* Fallback: no text-clipped backgrounds. The link keeps its color and gets a plain outline. */
a {
  color: var(--text);
  text-decoration: underline var(--focus-color);
}
a:focus-visible {
  outline: 2px solid var(--focus-color);
  outline-offset: 2px;
}

/* The guard tests the exact syntax the effect uses: the `text` keyword in the shorthand. */
@supports (background: linear-gradient(#000 0 0) text) {
  a {
    color: transparent;
    /* Layers, top to bottom: light text (swept in), dark text (underneath), the fill. */
    background:
      linear-gradient(#fff 0 0) 0 0 / 0% 100% no-repeat text,
      linear-gradient(var(--text) 0 0) 0 0 / 100% 100% no-repeat text,
      linear-gradient(var(--focus-color) 0 0) 0 0 / 0% 100% no-repeat;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  a:focus-visible {
    outline-color: transparent; /* the fill replaces the plain outline */
    background-size: 100% 100%; /* one value: every layer ends at 100% */
    transition: none; /* complete on the first frame; the resting rule animates the exit */
  }
  @media (prefers-reduced-motion: no-preference) {
    a {
      transition: background-size 0.25s;
    }
  }
}

/* Forced colors drop the background, so the text must come back */
@media (forced-colors: active) {
  a {
    background: none;
    color: LinkText;
  }
}
```

Check: 4.5:1 of `#fff` over `--focus-color`, and of `--text` over the page background, in light and dark.

## 6. Viewfinder corners

```css
.card {
  position: relative;
  scroll-margin-block: 8px; /* the corners reach 8px out */
}
.card::before {
  content: '';
  position: absolute;
  inset: -8px;
  pointer-events: none;
  --c: var(--focus-color);
  background:
    linear-gradient(var(--c) 0 0) top left / 18px 3px,
    linear-gradient(var(--c) 0 0) top left / 3px 18px,
    linear-gradient(var(--c) 0 0) top right / 18px 3px,
    linear-gradient(var(--c) 0 0) top right / 3px 18px,
    linear-gradient(var(--c) 0 0) bottom left / 18px 3px,
    linear-gradient(var(--c) 0 0) bottom left / 3px 18px,
    linear-gradient(var(--c) 0 0) bottom right / 18px 3px,
    linear-gradient(var(--c) 0 0) bottom right / 3px 18px;
  background-repeat: no-repeat;
  opacity: 0;
  transform: scale(1.08);
  transition:
    opacity 0.18s,
    transform 0.22s;
}
.card:focus-visible {
  outline: 2px solid transparent;
}
.card:focus-visible::before {
  opacity: 1;
  transform: none;
  transition: none;
}
@media (forced-colors: active) {
  .card::before {
    display: none; /* the system outline takes over */
  }
}
```

The corners are drawn outside the card. Check them with the neighbor open (the next card, an expanded panel); if they cover content, shrink the inset or draw them inside.

## 7. Brand veil

```css
.thumb {
  position: relative;
  display: block;
}
.thumb .veil {
  position: absolute;
  inset: 0;
  background: rgb(19 28 120 / 0.88);
  opacity: 0;
  transition: opacity 0.2s;
}
.thumb:is(:hover, :focus-visible) .veil {
  opacity: 1;
}
.thumb:focus-visible {
  outline: 2px solid transparent;
}
.thumb:focus-visible .veil {
  opacity: 1;
  transition: none; /* hover may fade in; focus does not */
  box-shadow: inset 0 0 0 3px #fff;
}
```

## 8. Focus inherits hover

```css
.card:is(:hover, :focus-visible) img {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 14px 28px rgb(0 0 0 / 0.25);
}
.card:is(:hover, :focus-visible) .title {
  text-decoration: underline 3px var(--focus-color);
  text-underline-offset: 5px;
}
.card:focus-visible {
  outline: 2px solid transparent;
}
.card:focus-visible img {
  /* what only the keyboard sees */
  box-shadow:
    0 14px 28px rgb(0 0 0 / 0.25),
    0 0 0 3px var(--focus-color);
}
```

## 9. Black and white to color, plus text

```css
.card img {
  filter: grayscale(1);
  transition: filter 0.3s;
}
.card:is(:hover, :focus-visible) img {
  filter: none;
}
.card:focus-visible {
  outline: 2px solid transparent;
}
.card:focus-visible img {
  transition: none;
}
.card:focus-visible .title {
  text-decoration: underline 3px var(--focus-color);
  text-underline-offset: 4px;
}
.card:focus-visible .title::after {
  content: ' →'; /* fallback */
  content: ' →' / ''; /* empty alt text: screen readers skip the arrow */
}
```

## 10. Marked row

The cursor's place is reserved at rest (`visibility: hidden`), so focus changes only paint and the text never moves. No bold: it changes the width of the text.

```css
.menu button::before {
  content: '›'; /* fallback */
  content: '›' / '';
  margin-inline-end: 0.5ch;
  visibility: hidden;
}
.menu button:focus-visible {
  outline: 2px solid transparent;
  background: color-mix(in srgb, var(--focus-color) 16%, white);
  box-shadow: inset 0 0 0 2px var(--focus-color);
}
.menu button:focus-visible::before {
  visibility: visible;
}
```

## 11. Ring with a gap

```css
.gallery a {
  display: block;
  border-radius: 14px;
}
.gallery a:focus-visible {
  outline: 3px solid var(--focus-color);
  outline-offset: 5px;
}
```

## 12. Inner ring

```css
.gallery a:focus-visible {
  outline: 3px solid var(--focus-color);
  outline-offset: -3px;
}
```

## 13. Offset frame

```css
.frame {
  position: relative;
  display: block;
}
.frame::after {
  content: '';
  position: absolute;
  inset: -6px;
  pointer-events: none;
  border: 3px solid var(--focus-color);
  border-radius: 18px;
  opacity: 0;
  transform: scale(0.94);
  transition:
    opacity 0.15s,
    transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.frame:focus-visible {
  outline: 2px solid transparent;
}
.frame:focus-visible::after {
  opacity: 1;
  transform: none;
  transition: none;
}
```

## 14. Action chip

```css
.promo {
  position: relative;
  display: block;
}
.promo .chip {
  position: absolute;
  left: 12px;
  bottom: 12px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--focus-color);
  color: #fff;
  font-weight: 600;
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity 0.15s,
    transform 0.15s;
}
.promo:focus-visible {
  outline: 2px solid transparent;
}
.promo:focus-visible .chip {
  opacity: 1;
  transform: none;
  transition: none;
}
```

## Motion

```css
@media (prefers-reduced-motion: reduce) {
  .field .bar,
  nav a::after,
  .card::before,
  .frame::after,
  .promo .chip,
  .thumb .veil {
    transition: none;
  }
}
```
