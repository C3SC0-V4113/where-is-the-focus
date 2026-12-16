# Focus in high contrast mode · Tailwind

## The right utility

| Version | Transparent outline (safe) | Outline removed (unsafe under shadows) |
| ------- | -------------------------- | -------------------------------------- |
| v4      | `outline-hidden`           | `outline-none`                         |
| v3      | `outline-none`             | `[outline-style:none]`                 |

In v4, `outline-hidden` generates `outline: 2px solid transparent; outline-offset: 2px`. Use it under any `ring-*`, `inset-ring-*`, `shadow-*` or background change. In v4, `outline-none` removes the outline entirely and focus disappears in high contrast mode.

## A ring with a system reinforcement

```html
<button
  class="focus-visible:ring-3 focus-visible:ring-blue-700 focus-visible:ring-offset-3 focus-visible:outline-hidden forced-colors:focus-visible:outline-3 forced-colors:focus-visible:outline-[color:Highlight]"
>
  Save
</button>
```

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

## Transparent text that must come back

```html
<a
  class="supports-[background:linear-gradient(#000_0_0)_text]:text-transparent forced-colors:bg-none forced-colors:text-[LinkText]"
>
  shipping terms
</a>
```

Check in the emulator that the text comes back: variant order in the generated CSS decides which rule wins.

## shadcn/ui

Look in `components/ui/` for the `outline-none` that sits next to `focus-visible:ring-*`. In Tailwind v4 projects change them to `outline-hidden`.

```bash
grep -rn "outline-none" components/ui | grep "ring"
```

`not-forced-colors:outline-hidden` (Tailwind 4.1+) applies the transparent outline only in normal mode, so a global `forced-colors` rule such as `outline: 3px solid Highlight` can paint the outline instead. Use it only when such a rule exists; otherwise keep plain `outline-hidden`.
