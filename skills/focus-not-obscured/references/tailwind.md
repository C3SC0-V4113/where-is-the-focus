# Nothing covers the focus · Tailwind

## Reserve the space of what is fixed

On the document root: 72px at the top, 56px at the bottom.

```html
<html class="scroll-pt-18 scroll-pb-14">
  …
</html>
```

Or on the container that scrolls:

```html
<div class="h-80 scroll-pt-15 scroll-pb-14 overflow-auto">…</div>
```

Give each focusable its own margin for the ring:

```html
<a href="/orders" class="scroll-my-2 focus-visible:outline-3 …">Order 1042</a>
```

## If the height changes

Use the variable the JS measures (see this skill's CSS reference for the `ResizeObserver`):

```html
<html class="scroll-pt-(--header-h) scroll-pb-(--banner-h)"></html>
```

In Tailwind v3 the syntax is `scroll-pt-[var(--header-h)]`, and spacing values off the default scale (`scroll-pt-18`, `scroll-pt-15`) become arbitrary (`scroll-pt-[72px]`).

## Carousel: leave room for the ring

```html
<div class="flex scroll-px-2.5 gap-4 overflow-x-auto p-2.5">
  <a
    href="/products/1"
    class="shrink-0 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
    >Product 1</a
  >
</div>
```

## Tab list: prefer wrapping

If it has to scroll, use the carousel recipe above.

```html
<div role="tablist" class="flex h-auto min-h-8 flex-wrap gap-1 p-0.5">…</div>
```

With a bounded width at small screens only: `max-sm:flex-wrap`, and let long labels wrap with `max-sm:min-w-0 max-sm:shrink max-sm:wrap-anywhere max-sm:whitespace-normal`.

## Ring inside

```html
<a
  href="/orders"
  class="focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-blue-700"
  >Order 1042</a
>
```

## shadcn/ui

Components with a scrolling container (`ScrollArea`, `Tabs` with an `overflow-x-auto` list, `Sheet`, `Command`) clip rings at their edge. Add padding to the viewport or let the list wrap. For `Accordion` triggers whose indicator extends past the control, add `scroll-my-2` (or the extent of your decoration) to the trigger.
