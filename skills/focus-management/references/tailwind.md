# Focus management · Tailwind

The JS is the same as in this skill's CSS reference. Only the styles change here.

## Modal

```html
<button
  id="open"
  class="rounded-lg bg-stone-900 px-5 py-3 text-white focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-blue-700"
>
  Delete project
</button>

<dialog id="dlg" aria-labelledby="t" class="rounded-xl p-6 backdrop:bg-black/50">
  <h2 id="t">Delete the project?</h2>
  <form method="dialog" class="mt-4 flex gap-2">
    <button
      autofocus
      class="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      Cancel
    </button>
    <button
      class="focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >
      Delete
    </button>
  </form>
</dialog>
```

## Silent return

```html
<button
  class="focus-visible:outline-3 focus-visible:outline-blue-700 data-silent-focus:focus-visible:outline-none"
></button>
```

## View heading

```html
<h1
  tabindex="-1"
  class="focus:outline-none focus-visible:underline focus-visible:decoration-blue-700 focus-visible:decoration-3 focus-visible:underline-offset-4"
>
  Orders
</h1>
```

## Notice for screen readers

```html
<p class="sr-only" aria-live="polite" id="notice"></p>
```

## Skip link

```html
<a
  href="#content"
  class="absolute top-3 left-3 z-50 -translate-y-[calc(100%+24px)] rounded-lg bg-stone-900 px-4 py-2 text-white transition-transform focus:translate-y-0 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 motion-reduce:transition-none"
>
  Skip to content
</a>
<main id="content"><!-- no tabindex on <main> --></main>
```

If the project already uses `sr-only focus:not-sr-only` for the link, that works too, as long as the focused state gets a visible ring (see `focus-indicator`).

## Focusable scrollable region

```html
<div
  tabindex="0"
  role="region"
  aria-labelledby="cap"
  class="overflow-x-auto focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
>
  <table>
    …
  </table>
</div>
```

## shadcn/ui

`Dialog`, `AlertDialog`, `Sheet` and `Popover` (Radix or Base UI) trap focus and return it to the trigger; do not rebuild that. Check two things: that the destructive `AlertDialog` opens on the safe button (set `autoFocus` on Cancel), and that the page's `<main>` is not given a `tabindex`. For `ScrollArea` content that scrolls, make the viewport focusable (`tabIndex={0}` with a name) and keep the ring outside.
