# Creative focus · Tailwind

Examples in Tailwind v4 with `blue-700` as the focus color; swap it for the project's token. All of them keep `focus-visible:outline-hidden` (or `focus:outline-hidden` on text fields), which leaves a transparent outline for high contrast mode. The focused state appears whole on the first frame: the `transition-*` class stays on the resting element and the focused variant adds `transition-none` (`focus-visible:`, `group-focus-visible:`, `peer-focus:`), so only leaving animates. In Tailwind v3, use `outline-none` instead, and see the v3 table in `focus-indicator` for the values that need arbitrary syntax (`border-b-[3px]`, `bg-[length:…]`, `bg-gradient-to-r`).

## 1. Growing line under the field

```html
<div class="group relative grid gap-1">
  <label class="text-sm text-stone-600 group-focus-within:text-blue-700">Email</label>
  <input class="peer border-b-[1.5px] border-stone-500 bg-transparent py-2 focus:outline-hidden" />
  <span
    class="absolute inset-x-0 bottom-0 h-[3px] scale-x-0 bg-blue-700 transition-transform peer-focus:scale-x-100 peer-focus:transition-none motion-reduce:transition-none"
  ></span>
</div>
```

## 2. Fill with a side bar

```html
<input
  class="rounded-md border border-stone-400 px-3 py-2 focus:border-blue-700 focus:bg-blue-50 focus:shadow-[inset_5px_0_0_var(--color-blue-700)] focus:outline-hidden"
/>
```

## 3. Button that inverts

```html
<button
  class="rounded-full border-2 border-current px-5 py-3 hover:bg-black/5 focus-visible:bg-stone-900 focus-visible:text-white focus-visible:outline-hidden"
>
  Download report
</button>
```

## 4. Partial and full underline

```html
<a
  class="relative py-1.5 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-blue-700 after:transition-transform hover:after:scale-x-35 focus-visible:text-blue-700 focus-visible:outline-hidden focus-visible:after:scale-x-100 focus-visible:after:transition-none"
>
  Products
</a>
```

## 5. Highlighter

Three layers sweep together when the link is released; focus is instant (`focus-visible:transition-none`). `box-decoration-clone` paints every line of a wrapped link as a complete box: Tailwind v4 emits both `-webkit-box-decoration-break` and `box-decoration-break`; v3 emits only the unprefixed one, so keep Autoprefixer in the build (it adds the prefix WebKit needs). The `supports-[…]` variant uses the same guard as the CSS reference, the `text` keyword in the `background` shorthand. That is the stricter test: the class list sets the layers with `bg-(image:…)` and the clip with a longhand, but only browsers that parse the shorthand form get the transparent text. `forced-colors:` brings the text back.

```html
<a
  class="box-decoration-clone text-neutral-900 underline decoration-blue-700 [--sweep:linear-gradient(#fff,#fff),linear-gradient(#171717,#171717),linear-gradient(var(--color-blue-700),var(--color-blue-700))] focus-visible:outline-2 focus-visible:outline-blue-700 supports-[background:linear-gradient(#000_0_0)_text]:bg-(image:--sweep) supports-[background:linear-gradient(#000_0_0)_text]:bg-size-[0%_100%,100%_100%,0%_100%] supports-[background:linear-gradient(#000_0_0)_text]:[background-clip:text,text,border-box] supports-[background:linear-gradient(#000_0_0)_text]:bg-no-repeat supports-[background:linear-gradient(#000_0_0)_text]:text-transparent supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:bg-size-[100%_100%] supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:outline-transparent supports-[background:linear-gradient(#000_0_0)_text]:focus-visible:transition-none supports-[background:linear-gradient(#000_0_0)_text]:motion-safe:transition-[background-size] supports-[background:linear-gradient(#000_0_0)_text]:motion-safe:duration-250 forced-colors:bg-none forced-colors:text-[LinkText]"
>
  shipping terms
</a>
```

The two text layers are clipped to the text (`text`) and the fill to the border box. Without `@supports` support the link keeps its dark color and a plain outline. This is long on purpose; if the project has several, extract it into a `@utility` in the entry CSS (see 6).

## 6. Viewfinder corners

With this many backgrounds, a custom utility in the entry CSS is better:

```css
@utility focus-viewfinder {
  position: relative;
  scroll-margin-block: 8px;
  &::before {
    /* the same block as .card::before in the CSS reference */
    pointer-events: none;
  }
  &:focus-visible {
    outline: 2px solid transparent;
  }
  &:focus-visible::before {
    opacity: 1;
    transform: none;
    transition: none;
  }
  @media (forced-colors: active) {
    &::before {
      display: none;
    }
  }
}
```

```html
<a class="focus-viewfinder rounded-lg border p-4">Team plan</a>
```

If you draw each corner as its own element, keep them `aria-hidden`, `pointer-events-none`, `forced-colors:hidden` and `opacity-0` until `group-focus-visible`:

```html
<span
  aria-hidden="true"
  class="pointer-events-none absolute -top-2 -left-2 size-4.5 border-t-3 border-l-3 border-blue-700 opacity-0 group-focus-visible:opacity-100 forced-colors:hidden"
></span>
```

## 7. Brand veil

```html
<a class="group relative block overflow-hidden rounded-lg focus-visible:outline-hidden">
  <img src="route.jpg" alt="" />
  <span
    class="absolute inset-0 grid place-items-center bg-blue-950/90 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-focus-visible:inset-ring-3 group-focus-visible:inset-ring-white group-focus-visible:transition-none"
  >
    See route →
  </span>
</a>
```

## 8. Focus inherits hover

```html
<a class="group block focus-visible:outline-hidden">
  <img
    src="…"
    alt=""
    class="rounded-xl group-hover:-translate-y-1 group-hover:scale-[1.02] group-hover:shadow-xl group-focus-visible:-translate-y-1 group-focus-visible:scale-[1.02] group-focus-visible:shadow-xl group-focus-visible:ring-3 group-focus-visible:ring-blue-700"
  />
  <span
    class="decoration-blue-700 decoration-3 underline-offset-5 group-hover:underline group-focus-visible:underline"
    >Summer destinations</span
  >
</a>
```

## 9. Black and white to color, plus text

```html
<a class="group block focus-visible:outline-hidden">
  <img
    src="…"
    alt=""
    class="grayscale transition-[filter] group-hover:grayscale-0 group-focus-visible:grayscale-0 group-focus-visible:transition-none"
  />
  <span
    class="decoration-blue-700 decoration-3 underline-offset-4 group-focus-visible:underline group-focus-visible:after:content-['_→'_/_'']"
  >
    Destinations
  </span>
</a>
```

## 10. Marked row

The cursor's place is reserved at rest (`before:invisible`), so focus changes only paint and the text never moves. No bold: it changes the width of the text.

```html
<button
  class="w-full px-3 py-2 text-left before:invisible before:mr-[0.5ch] before:content-['›'_/_''] focus-visible:bg-blue-50 focus-visible:inset-ring-2 focus-visible:inset-ring-blue-700 focus-visible:outline-hidden focus-visible:before:visible"
>
  Move to folder
</button>
```

## 11. Ring with a gap

```html
<a
  class="block rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-5 focus-visible:outline-blue-700"
></a>
```

## 12. Inner ring

```html
<a
  class="block rounded-2xl focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-blue-700"
></a>
```

## 13. Offset frame

```html
<a class="group relative block focus-visible:outline-hidden">
  <img src="…" alt="" class="rounded-2xl" />
  <span
    class="pointer-events-none absolute -inset-1.5 scale-95 rounded-[18px] border-3 border-blue-700 opacity-0 transition duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-focus-visible:scale-100 group-focus-visible:opacity-100 group-focus-visible:transition-none motion-reduce:transition-none"
  ></span>
</a>
```

## 14. Action chip

```html
<a class="group relative block focus-visible:outline-hidden">
  <img src="…" alt="" class="rounded-2xl" />
  <span
    class="absolute bottom-3 left-3 translate-y-1.5 rounded-full bg-blue-700 px-3 py-1.5 font-semibold text-white opacity-0 transition group-focus-visible:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:transition-none motion-reduce:transition-none"
  >
    See collection →
  </span>
</a>
```

## shadcn/ui

shadcn components already draw a ring from `--ring`, and a global rule in the project (see `focus-indicator`, shadcn reference) usually applies it. For one component with a creative pattern, pass `data-focus="custom"` and the pattern's classes through `className`: the global rule excludes `[data-focus]`, so the component's own rules win. Keep `focus-visible:outline-hidden` (or `not-forced-colors:outline-hidden` when a global `:focus-visible` rule supplies the outline in forced colors). Do not edit `components/ui/` for a one-off pattern.
