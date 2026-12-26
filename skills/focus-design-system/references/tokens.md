# Focus tokens

## W3C DTCG format

```json
{
  "focus": {
    "color": { "$type": "color", "$value": "{color.brand.600}" },
    "color-on-dark": { "$type": "color", "$value": "{color.brand.300}" },
    "gap": { "$type": "color", "$value": "{color.surface}" },
    "width": { "$type": "dimension", "$value": "3px" },
    "offset": { "$type": "dimension", "$value": "3px" }
  }
}
```

| Token                 | Use                                 | Rule                              |
| --------------------- | ----------------------------------- | --------------------------------- |
| `focus.color`         | Main band on light surfaces         | ≥ 3:1 against every light surface |
| `focus.color-on-dark` | Main band on dark or brand surfaces | ≥ 3:1 against every dark surface  |
| `focus.gap`           | Inner band of the double ring       | The opposite of `focus.color`     |
| `focus.width`         | Width                               | 2 px minimum; 3 px recommended    |
| `focus.offset`        | Separation from the element         | 2-3 px; 4-6 px on images          |

## Double ring as a composite

A double ring is two shadows built from the tokens, plus the transparent outline. Document it as one composite so nobody re-derives it:

```json
{
  "focus": {
    "ring": {
      "$type": "shadow",
      "$value": [
        {
          "color": "{focus.gap}",
          "offsetX": "0px",
          "offsetY": "0px",
          "blur": "0px",
          "spread": "{focus.offset}"
        },
        {
          "color": "{focus.color}",
          "offsetX": "0px",
          "offsetY": "0px",
          "blur": "0px",
          "spread": "6px"
        }
      ]
    }
  }
}
```

The second spread is the sum of `focus.offset` and `focus.width` (3 px + 3 px = 6 px). DTCG has no arithmetic, so compute it in the build step and keep it in sync with the two tokens. The values in this file use the string form of the earlier DTCG drafts; newer versions of the spec use structured values (an object with a number and a unit), so check which version your token tool reads. The outline is not part of the shadow: keep `outline: 2px solid transparent` as a documented rule next to the token.

## Modes

Define a light and a dark mode for `focus.color` and `focus.gap`, and let surface variants (`on-dark`, `on-brand`, `on-photo`) override them in context. A component never picks a color by itself; it inherits the focus tokens of the surface it sits on.

## How they are consumed

- **CSS:** as custom properties (`--focus-color`, `--focus-gap`, `--focus-width`, `--focus-offset`, `--focus-color-on-dark`). See `focus-indicator`, CSS reference.
- **Tailwind v4:** in `@theme` (`--color-focus`, `--color-focus-gap`, `--color-focus-on-dark`). See `focus-indicator`, Tailwind reference. Tailwind v3: the same values under `theme.extend.colors` in `tailwind.config.js`.
- **shadcn/ui:** the `--ring` token plays `focus.color` (and `--background` plays `focus.gap`). See `focus-indicator`, shadcn reference. Route A: edit the components in `components/ui/` so each carries the same `focus-visible:focus-ring` (see the shadcn reference in `focus-indicator`). Route B, the alternative when you do not want to edit them: a global rule outside any `@layer` that targets the primitives by `data-slot`.
- **Style Dictionary / Tokens Studio:** export `focus.*` to the CSS custom properties above; the names must match what `focus-indicator` uses.

## Contrast check

Measure each pair: `focus.color` against the background, card, popover and primary color, in light and dark. With a double ring, it is enough that one of the two bands reaches 3:1 against the background. For text on a creative fill (the highlighter), check 4.5:1.
