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
const measure = (el, prop, { root = document.documentElement, extra = 8 } = {}) => {
  if (!el) return null;
  const update = () => root.style.setProperty(prop, `${el.offsetHeight + extra}px`);
  update();
  const observer = new ResizeObserver(update);
  observer.observe(el);
  return observer; // call observer.disconnect() on teardown
};

measure(document.querySelector('.site-header'), '--header-h');
measure(document.querySelector('.cookie-banner'), '--banner-h');
```

Write the variable on the element that owns the scroll: the root for a page (the default above), or the container for a panel (`{ root: panel }`). Custom properties inherit downward, so a value written on a child never reaches `scroll-padding` on `html`. Disconnect the observer when the component is removed.

## Carousel or scrolling list: leave room for the ring

```css
.carousel {
  overflow-x: auto;
  padding: 10px; /* ≥ ring width + offset (2px + 5px = 7px, rounded up) */
  scroll-padding-inline: 10px;
}
```

## Tab list: prefer wrapping

If it has to scroll, use the carousel recipe above.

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
