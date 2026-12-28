# Composite components · Tailwind

The JS is the same as in this skill's CSS reference.

## Tab with roving tabindex

```html
<button
  role="tab"
  aria-selected="true"
  tabindex="0"
  class="border-b-3 border-transparent px-4 py-2 focus-visible:bg-blue-50 focus-visible:inset-ring-2 focus-visible:inset-ring-blue-700 focus-visible:outline-hidden aria-selected:border-stone-900 forced-colors:focus-visible:-outline-offset-2 forced-colors:aria-selected:underline forced-colors:aria-selected:decoration-2"
>
  Description
</button>
```

`focus-visible:outline-hidden` (not `outline-none`) leaves the transparent outline that high contrast mode repaints, and `forced-colors:focus-visible:-outline-offset-2` keeps it inside, so a scrolling list does not clip it. In Tailwind v3, use `outline-none` and `ring-2 ring-inset` in place of `inset-ring-2`, and `border-b-[3px]`.

## Virtual focus

The container carries `group`; the active option is marked with `data-active` instead of the `.is-active` class.

```html
<ul
  role="listbox"
  tabindex="0"
  aria-activedescendant="opt-m"
  class="group rounded-lg border border-stone-400 focus-visible:border-blue-700 focus-visible:outline-hidden"
>
  <li
    role="option"
    id="opt-m"
    data-active
    aria-selected="true"
    class="px-3 py-2 group-focus-visible:data-active:bg-blue-50 group-focus-visible:data-active:inset-ring-2 group-focus-visible:data-active:inset-ring-blue-700 forced-colors:group-focus-visible:data-active:outline-2 forced-colors:group-focus-visible:data-active:outline-[color:Highlight]"
  >
    M
  </li>
</ul>
```

In the JS, replace `classList.add('is-active')` with `o.toggleAttribute('data-active', true)` and remove it from the other options.

## shadcn/ui

`Tabs`, `DropdownMenu`, `Select`, `Command` and `RadioGroup` (Radix or Base UI) already implement roving tabindex or `aria-activedescendant`. Do not duplicate the logic: review only the style of the `focus-visible:` or `data-highlighted:` state, that it has contrast and a high contrast rule, and that no `overflow-x-auto` on the `TabsList` clips the ring (see `focus-not-obscured`).
