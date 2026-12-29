# Composite components · HTML, CSS and JS

## Roving tabindex in tabs

```html
<div role="tablist" aria-label="Product" id="tablist">
  <button role="tab" aria-selected="true" aria-controls="p1" id="t1" tabindex="0">
    Description
  </button>
  <button role="tab" aria-selected="false" aria-controls="p2" id="t2" tabindex="-1">Sizing</button>
  <button role="tab" aria-selected="false" aria-controls="p3" id="t3" tabindex="-1">
    Shipping
  </button>
</div>
<div role="tabpanel" id="p1" aria-labelledby="t1" tabindex="0">…</div>
```

```js
const tabs = [...tablist.querySelectorAll('[role="tab"]')];

tablist.addEventListener('keydown', (e) => {
  const i = tabs.indexOf(document.activeElement);
  const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (n === undefined) return;
  e.preventDefault();
  const t = tabs[(n + tabs.length) % tabs.length];
  tabs.forEach((x) => (x.tabIndex = -1)); // out of the Tab order
  t.tabIndex = 0; // the only one that enters
  t.focus();
  activate(t); // aria-selected and show its panel
});
```

```css
[role='tab'] {
  border-bottom: 3px solid transparent;
}
[role='tab'][aria-selected='true'] {
  border-bottom-color: currentColor;
}
[role='tab']:focus-visible {
  outline: 2px solid transparent;
  background: color-mix(in srgb, var(--focus-color) 10%, white);
  box-shadow: inset 0 0 0 2px var(--focus-color);
}
@media (forced-colors: active) {
  [role='tab']:focus-visible {
    outline: 3px solid Highlight;
    outline-offset: -3px; /* inside too, so a scrolling list does not clip it */
    box-shadow: none;
  }
  [role='tab'][aria-selected='true'] {
    text-decoration: underline 2px; /* the selected border color is not enough in forced colors */
  }
}
```

The ring is drawn inside (`inset`), so a tab list that clips its overflow cannot cut it.

## Virtual focus with aria-activedescendant

```html
<ul role="listbox" tabindex="0" aria-label="Size" aria-activedescendant="opt-m" class="listbox">
  <li role="option" id="opt-s">S</li>
  <li role="option" id="opt-m" class="is-active" aria-selected="true">M</li>
  <li role="option" id="opt-l">L</li>
</ul>
```

```css
/* The container has the real focus */
.listbox:focus-visible {
  outline: 2px solid transparent; /* high contrast */
  border-color: var(--focus-color);
}
/* The active option, only if keyboard focus got us here */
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

```js
listbox.addEventListener('keydown', (e) => {
  const opts = [...listbox.querySelectorAll('[role="option"]')];
  const i = opts.findIndex((o) => o.classList.contains('is-active'));
  const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: opts.length - 1 }[e.key];
  if (n === undefined) return;
  e.preventDefault();
  const o = opts[Math.max(0, Math.min(n, opts.length - 1))];
  opts.forEach((x) => x.classList.remove('is-active'));
  o.classList.add('is-active');
  listbox.setAttribute('aria-activedescendant', o.id);
  o.scrollIntoView({ block: 'nearest' });
});
```
