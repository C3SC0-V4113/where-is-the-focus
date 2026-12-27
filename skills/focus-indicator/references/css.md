# Focus indicator · CSS

## Recommended base

```css
:root {
  --focus-color: #2346d8; /* ≥ 3:1 against the surface */
  --focus-gap: #ffffff; /* inner band of the double ring */
  --focus-width: 3px;
  --focus-offset: 3px;
}

/* 1. Nothing for the mouse */
:focus:not(:focus-visible) {
  outline: none;
}

/* 2. A clear ring for the keyboard */
:focus-visible {
  outline: var(--focus-width) solid var(--focus-color);
  outline-offset: var(--focus-offset);
}
```

What you usually find instead:

```css
button:focus {
  outline: 2px solid blue;
} /* shows after every click */
*:focus {
  outline: none;
} /* removes it for everyone: a 2.4.7 failure */
```

## Double ring

```css
.btn:focus-visible {
  outline: 2px solid transparent; /* painted by high contrast mode */
  outline-offset: 2px;
  box-shadow:
    0 0 0 var(--focus-offset) var(--focus-gap),
    0 0 0 calc(var(--focus-offset) + var(--focus-width)) var(--focus-color);
}
```

With `box-shadow` the ring follows the element's `border-radius` and takes up no space.

## Color per theme

```css
@media (prefers-color-scheme: dark) {
  :root {
    --focus-color: #8ea6ff;
    --focus-gap: #10131c;
  }
}

/* On brand or dark surfaces inside a light page */
.on-dark {
  --focus-color: var(--focus-color-on-dark, #ffffff);
  --focus-gap: #10131c;
}
```

## Linked images

```css
a:has(> img),
.card-link {
  display: block; /* or inline-block */
  border-radius: 14px; /* the outline follows the radius */
}
a > img {
  display: block;
  border-radius: inherit;
}

/* Separated from the photo */
.card-link:focus-visible {
  outline-offset: 5px;
}

/* Or inside, if there is overflow: hidden or tight cards */
.card-link.inset:focus-visible {
  outline-offset: calc(var(--focus-width) * -1);
}
```

## Indicators drawn outside the control

```css
.trigger {
  position: relative;
  scroll-margin-block: 8px; /* the corners reach 8px out */
}
.trigger .corner {
  position: absolute;
  inset: -8px; /* keep it small */
  pointer-events: none; /* never intercept clicks */
}
.trigger:focus-visible {
  outline: 2px solid transparent; /* high contrast mode */
}
@media (forced-colors: active) {
  .trigger .corner {
    display: none; /* the system outline takes over */
  }
}
```

## Motion, neighbors and wrapped links

The ring shows on the first frame, so the focused rule never carries a transition. List properties instead of `all`, which would animate the ring.

```css
.btn {
  transition:
    color 0.15s,
    background-color 0.15s; /* not `all` */
}
.btn:focus-visible {
  transition: none; /* the ring is whole at once */
}

/* A sibling's background would cover the ring */
.segmented {
  isolation: isolate; /* the raise stays inside the group */
}
.segmented button:focus-visible {
  position: relative; /* only for static elements; on an absolute or sticky one set just z-index */
  z-index: 1;
}

/* A fill or padding on a link that wraps: on the resting rule, so focus moves nothing */
a {
  padding-inline: 2px;
  -webkit-box-decoration-break: clone; /* the only form WebKit reads */
  box-decoration-break: clone;
}
a:focus-visible {
  background: var(--focus-color);
  color: #fff;
}
```
