# Focus management · HTML, CSS and JS

## Native modal with initial focus and return

```html
<button id="open">Delete project…</button>

<dialog id="dlg" aria-labelledby="t" aria-describedby="d">
  <h2 id="t">Delete the project?</h2>
  <p id="d">24 files will be deleted.</p>
  <form method="dialog">
    <button autofocus>Cancel</button>
    <!-- safe button first -->
    <button value="delete">Delete</button>
  </form>
</dialog>
```

```js
open.addEventListener('click', () => dlg.showModal());
// showModal() returns focus to the trigger when the dialog closes.
// For a custom overlay (not a <dialog>), return it yourself in your own close handler:
// closeOverlay(() => open.focus());
```

## Silent return (only if needed)

```js
let lastInput = 'keyboard';
addEventListener('pointerdown', () => (lastInput = 'pointer'), true);
addEventListener('keydown', () => (lastInput = 'keyboard'), true);

function returnFocus(el) {
  if (lastInput === 'pointer') {
    el.dataset.silentFocus = '';
    const clear = () => delete el.dataset.silentFocus;
    el.addEventListener('blur', clear, { once: true });
    addEventListener('keydown', clear, { once: true, capture: true });
  }
  el.focus();
}
```

```css
[data-silent-focus]:focus-visible {
  outline: none;
  box-shadow: none;
}
```

## View change in an SPA

```js
function goTo(view) {
  render(view);
  document.title = `${view.title} · Shop`;
  const h1 = document.querySelector('main h1');
  h1.tabIndex = -1; // focusable by script only
  h1.focus(); // the screen reader announces the title
}
```

```css
h1:focus {
  outline: none;
}
h1:focus-visible {
  text-decoration: underline 3px var(--focus-color);
  text-underline-offset: 4px;
}
```

## Deleting without losing focus

```html
<p class="sr-only" aria-live="polite" id="notice"></p>
```

```js
function remove(row, name) {
  const rows = [...list.children];
  const i = rows.indexOf(row);
  const target = rows[i + 1] ?? rows[i - 1];
  row.remove();
  (target?.querySelector('button') ?? heading).focus();
  notice.textContent = `${name} deleted`;
}
```

`heading` is the list's title, with `tabindex="-1"`.

## Skip link

```html
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header>…</header>
  <main id="content">…</main>
  <!-- no tabindex on <main> -->
</body>
```

```css
.skip {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 100;
  transform: translateY(calc(-100% - 24px));
  transition: transform 0.15s;
}
.skip:focus {
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .skip {
    transition: none;
  }
}
```

Following the link scrolls to `#content` and, per the HTML standard, moves the sequential focus navigation starting point there, so the next Tab continues from the content. This needs no JavaScript and no `tabindex`.

If the target must take real focus (for example so a screen reader announces it), make it focusable only for programmatic focus and take the `tabindex` away on blur and on pointer interaction:

```js
const main = document.getElementById('content');

// Focusable only for the jump.
document.querySelector('.skip').addEventListener('click', () => {
  main.tabIndex = -1;
});

// Give it back as soon as focus leaves...
main.addEventListener('blur', () => main.removeAttribute('tabindex'));

// ...and before a click inside can focus the container.
document.addEventListener('pointerdown', (event) => {
  if (main.contains(event.target)) {
    if (document.activeElement === main) main.blur();
    main.removeAttribute('tabindex');
  }
});
```

```css
#content:focus {
  outline: none; /* a large container: no ring */
}
```

If the page must also work without scripts, you can ship the `tabindex="-1"` in the HTML and let this script remove it on `pointerdown` and blur. Nested regions that carry `tabindex="-1"` (code panels, widgets) behave the same way: a click on their text focuses them. Remove or avoid their `tabindex` unless something calls `focus()` on them, and restore it after the pointer's default action if a script still needs it.

## Focusable scrollable region

```html
<div class="table-scroll" tabindex="0" role="region" aria-labelledby="cap">
  <table>
    <caption id="cap">
      Plan comparison
    </caption>
    …
  </table>
</div>
```

```css
.table-scroll {
  overflow-x: auto;
}
.table-scroll:focus-visible {
  outline: 3px solid var(--focus-color);
  outline-offset: 2px; /* outside: its own scroll does not clip it */
}
```

Make it focusable only when it really overflows:

```js
const mark = (el) => {
  if (el.scrollWidth > el.clientWidth) {
    el.tabIndex = 0;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Code example');
  } else {
    ['tabindex', 'role', 'aria-label'].forEach((a) => el.removeAttribute(a));
  }
};
const ro = new ResizeObserver((entries) => entries.forEach((e) => mark(e.target)));
document.querySelectorAll('pre').forEach((p) => ro.observe(p));
```

Server-rendered markup should start focusable (`tabindex="0"`) and let this script remove it, so a keyboard user is never left without access before hydration.
