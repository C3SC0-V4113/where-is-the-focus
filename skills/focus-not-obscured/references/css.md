# Nothing covers the focus · CSS

## Reserve the space of what is fixed

```css
html {
  scroll-padding-top: var(--header-h, 72px);
  scroll-padding-bottom: var(--banner-h, 0px);
}

/* If a container scrolls, it goes on the container */
.scroll-panel {
  scroll-padding-block: 56px 64px;
}

/* Room for the ring and any decoration drawn outside the control */
.card-link {
  scroll-margin-block: 8px;
}
```

## If the height changes

```js
// The header grows when the window narrows or a notice appears,
// and larger text makes both taller: measure instead of guessing.
const measure = (el, prop, extra = 8) => {
  const update = () => el.parentElement.style.setProperty(prop, `${el.offsetHeight + extra}px`);
  update();
  return new ResizeObserver(update).observe(el);
};

measure(document.querySelector('.site-header'), '--header-h');
measure(document.querySelector('.cookie-banner'), '--banner-h');
```

Set the variable on the element that owns the scroll (the root for a page, the container for a panel) so `scroll-padding` can read it. Disconnect the observer when the component is removed.

## Carousel or scrolling list: leave room for the ring

```css
.carousel {
  overflow-x: auto;
  padding: 10px; /* ≥ ring width + offset (2px + 5px = 7px, rounded up) */
  scroll-padding-inline: 10px;
}
```

## Tab list: wrap, do not scroll

```css
.tabs {
  display: flex;
  flex-wrap: wrap; /* no overflow: nothing to clip the ring */
  gap: 4px;
  padding: 2px;
  min-height: 32px; /* grows with its content */
}
```

## Alternative: ring inside

```css
.carousel > a:focus-visible {
  outline: 3px solid var(--focus-color);
  outline-offset: -3px;
}
```
