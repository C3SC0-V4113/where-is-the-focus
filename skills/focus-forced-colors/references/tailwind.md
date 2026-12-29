# Focus in high contrast mode · Tailwind

## The right utility

| Version | Transparent outline (safe) | Outline removed (unsafe under shadows) |
| ------- | -------------------------- | -------------------------------------- |
| v4      | `outline-hidden`           | `outline-none`                         |
| v3      | `outline-none`             | `[outline-style:none]`                 |

In v4, `outline-hidden` removes the outline in normal mode (`outline-style: none`) and, only inside `@media (forced-colors: active)`, sets `outline: 2px solid transparent; outline-offset: 2px` so the system paints it. Always put it behind `focus-visible:` (or another state); on its own it outlines the control at rest in high contrast mode. Use it under any `ring-*`, `inset-ring-*`, `shadow-*` or background change. In v4, `outline-none` removes the outline entirely and focus disappears in high contrast mode.

## A ring with a system reinforcement

```html
<button
  class="focus-visible:ring-3 focus-visible:ring-blue-700 focus-visible:ring-offset-3 focus-visible:outline-hidden forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-[color:Highlight] forced-colors:focus-visible:outline-solid"
>
  Save
</button>
```

`outline-hidden` sets `--tw-outline-style: none` when focused, and `outline-3` reads that variable. Without `forced-colors:focus-visible:outline-solid` the reinforcement keeps `outline-style: none` and focus disappears in forced colors. (Compiled with Tailwind 4.3.3: `outline-hidden` emits `--tw-outline-style: none`; `forced-colors:…:outline-3` emits `outline-style: var(--tw-outline-style)`; `outline-solid` emits `--tw-outline-style: solid`.) A single arbitrary `outline-[3px_solid_Highlight]` does not work: it compiles to `outline-color: 3px solid Highlight`.

## Focus built from a fill

```html
<button
  class="focus-visible:bg-blue-50 focus-visible:inset-ring-2 focus-visible:inset-ring-blue-700 focus-visible:outline-hidden"
>
  Move to folder
</button>
```

## Virtual focus

The container carries `group` and the real focus; the active option is marked with `data-active`.

```html
<ul
  role="listbox"
  tabindex="0"
  aria-activedescendant="opt-m"
  class="group focus-visible:outline-hidden …"
>
  <li
    id="opt-m"
    role="option"
    data-active
    class="group-focus-visible:data-active:bg-blue-50 group-focus-visible:data-active:inset-ring-2 group-focus-visible:data-active:inset-ring-blue-700 forced-colors:group-focus-visible:data-active:outline-2 forced-colors:group-focus-visible:data-active:outline-[color:Highlight]"
  >
    M
  </li>
</ul>
```

## Selected states, tracks and spare borders

| Part                        | Add                                                                                                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checked radio               | `forced-colors:data-checked:border-[Highlight]`, and `forced-colors:bg-[Highlight]` on the dot                                                                                               |
| Active tab                  | `forced-colors:data-active:forced-color-adjust-none forced-colors:data-active:border-[Highlight]! forced-colors:data-active:bg-[Highlight]! forced-colors:data-active:text-[HighlightText]!` |
| Slider or progress track    | `forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]`                                                                                                     |
| Slider range, progress fill | `forced-colors:bg-[Highlight]`                                                                                                                                                               |
| Transparent border at rest  | `forced-colors:border-[Canvas]`                                                                                                                                                              |

These use the Base UI attributes `data-checked` and `data-active`. With Radix, write `data-[state=checked]` and `data-[state=active]`. The `!` on the tab stops colors set where the component is used, such as `dark:data-active:text-…`, from winning. `forced-color-adjust-none` stops Chromium from painting a `Canvas` plate behind the label, which hides it. With that opt-out a transparent outline stays transparent and a resting shadow comes back, so also add `forced-colors:data-active:shadow-none!` and `forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-[Highlight]` to the tab. `border-[Canvas]` suits an element on the page background; on another surface use that surface's system color.

## Transparent text that must come back

```html
<a
  href="/shipping"
  class="supports-[background:linear-gradient(#000_0_0)_text]:text-transparent forced-colors:bg-none forced-colors:text-[LinkText] …"
>
  shipping terms
</a>
```

This is only the restore half. The `…` stands for the background layers that make the effect work (an effect you still choose to build with `background-clip: text`; the highlighter in `focus-creative` no longer does); on its own, `text-transparent` makes the text invisible. Check in the emulator that the text comes back: variant order in the generated CSS decides which rule wins.

## shadcn/ui

Components in `components/ui/` often pair `outline-none` with `focus-visible:ring-*`, which erases focus in forced colors. Edit them (Route A in the `focus-indicator` shadcn reference): remove the `outline-none` and add `focus-visible:focus-ring`, a utility that sets a transparent outline that forced colors repaint. If you prefer not to edit them, Route B in the same reference, a global rule placed outside any `@layer`, does the same without touching the files.

```bash
grep -rn "outline-none" --include=*.tsx components/ui src/components/ui 2>/dev/null | grep "ring"
```

A bare `outline-hidden` on a control paints a 2px system-color outline at rest in forced colors, so the focused control cannot be told apart. Put it behind `focus-visible:`. Where a global `:focus-visible` rule already supplies the focus outline (as in a shadcn project that applies one `focus-ring` utility), `not-forced-colors:outline-hidden` removes the outline in normal mode only and leaves forced colors to that global rule.
