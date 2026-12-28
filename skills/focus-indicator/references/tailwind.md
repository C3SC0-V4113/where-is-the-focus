# Focus indicator · Tailwind

Examples in Tailwind v4. The differences from v3 are at the end.

## Keyboard, not click

```html
<!-- Before: also shows after every click -->
<button class="focus:outline-3 focus:outline-red-700">Save changes</button>

<!-- After: keyboard only -->
<button
  class="focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-blue-700"
>
  Save changes
</button>
```

## A focus token in the theme

```css
@import 'tailwindcss';

@theme {
  --color-focus: #2346d8;
  --color-focus-gap: #ffffff;
  --color-focus-on-dark: #8ea6ff;
}
```

```html
<button class="focus-visible:outline-focus focus-visible:outline-3 focus-visible:outline-offset-3">
  Save
</button>
```

## Double ring

`ring-*` and `ring-offset-*` use `box-shadow`. Underneath goes `focus-visible:outline-hidden`, which removes the outline in normal mode and, under `forced-colors: active`, leaves a transparent outline that the system repaints.

```html
<button
  class="focus-visible:ring-focus focus-visible:ring-offset-focus-gap focus-visible:ring-3 focus-visible:ring-offset-3 focus-visible:outline-hidden"
>
  Save
</button>
```

Or with an arbitrary shadow:

```html
<button
  class="focus-visible:shadow-[0_0_0_3px_#fff,0_0_0_6px_#141414] focus-visible:outline-hidden"
>
  Save
</button>
```

## Linked images

```html
<a
  href="/collections/summer"
  class="focus-visible:outline-focus block rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-5"
>
  <img src="…" alt="Summer collection" class="block rounded-[inherit]" />
</a>
```

Inside, if the parent has `overflow-hidden`:

```html
<a
  href="/collections/summer"
  class="focus-visible:outline-focus block rounded-2xl focus-visible:outline-3 focus-visible:-outline-offset-3"
  ><img src="…" alt="Summer collection" class="block rounded-2xl"
/></a>
```

## Indicators drawn outside the control

```html
<button class="group relative scroll-my-2 focus-visible:outline-hidden">
  Question
  <span
    aria-hidden="true"
    class="border-focus pointer-events-none absolute -top-2 -left-2 size-4.5 border-t-3 border-l-3 opacity-0 group-focus-visible:opacity-100 forced-colors:hidden"
  ></span>
</button>
```

`forced-colors:hidden` hides the decoration in high contrast mode. The transparent outline from `focus-visible:outline-hidden` is what the system repaints there, so the control keeps a visible indicator. Keep `outline-hidden` behind `focus-visible:`: on its own it paints a system outline on every control at rest in forced colors, and the focused one can no longer be told apart.

## Motion, neighbors and wrapped links

The ring shows on the first frame, so the focused state never animates. List properties instead of `transition-all`, which would animate the ring, and add `transition-none` when focused if a `transition-*` class stays on the element. `box-decoration-clone` emits both the prefixed and the plain property in v4; in v3 it emits only the plain one, so keep Autoprefixer. Do not put `relative` on an element that is already `absolute` or `sticky`: use only the `z-*` class there.

```html
<button class="transition-colors focus-visible:transition-none"></button>

<!-- A sibling's background would cover the ring: isolate the group, raise the focused one -->
<div class="isolate flex">
  <button class="relative focus-visible:z-1"></button>
</div>

<!-- A fill or padding on a link that wraps: both on the resting element -->
<a
  href="/shipping"
  class="box-decoration-clone px-0.5 focus-visible:bg-blue-700 focus-visible:text-white"
  >shipping terms</a
>
```

## Tailwind v3

| What                                        | v4                                  | v3                                                   |
| ------------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| Transparent outline (safe in high contrast) | `outline-hidden`                    | `outline-none`                                       |
| Remove the outline entirely                 | `outline-none`                      | no utility: `[outline-style:none]`                   |
| Default ring (`ring`) width                 | 1 px                                | 3 px                                                 |
| Inner ring                                  | `inset-ring-*`                      | `ring-inset` with `ring-*`                           |
| Outline / ring widths beyond the scale      | `outline-3`, `ring-3`               | `outline-[3px]`, `ring-[3px]` (`ring` alone is 3 px) |
| Offsets beyond the scale                    | `outline-offset-3`, `ring-offset-3` | `outline-offset-[3px]`, `ring-offset-[3px]`          |
| Variable in a utility                       | `scroll-pt-(--header-h)`            | `scroll-pt-[var(--header-h)]`                        |

In v3, `outline-none` is the right choice under a `ring-*`. In v4 the right choice is `outline-hidden`: `outline-none` erases the focus in high contrast mode. When migrating from v3 to v4, rename every `outline-none`.
