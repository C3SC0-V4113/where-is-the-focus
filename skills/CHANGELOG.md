# Changelog

Changes to the focus skills. The version is the one in `.claude-plugin/plugin.json`.

## 0.2.0 (unreleased)

Focus effects now appear complete on the first frame, and the shadcn/ui advice no longer asks you to edit `components/ui/`.

- **No half-drawn focus.** The focused state carries no transition. Only leaving or hover may animate. `transition: all` and `transition-all` are called out because they animate the ring.
- **Highlighter** (`focus-creative`, pattern 5) is now a plain fill with light text, instant in both directions. The sweep built with `color: transparent` and `background-clip: text` is gone because it broke in Firefox.
- **Marked row** (pattern 10) reserves the cursor's place and drops the bold, so the text never shifts.
- **Pattern 13** is renamed "Offset frame".
- **One language per site.** New guidance in `focus-creative` on choosing a few gestures by element type and keeping the ring for controls, plus rules for fills that must win over hover colors and for brand-colored surfaces.
- **shadcn/ui** (`focus-indicator`): fix focus without editing `components/ui/`. Use the `--ring` token plus one global rule, outside any `@layer`, that targets the primitives by `data-slot`. A component with its own pattern opts out with `data-focus`.
- **New problems covered:** links that wrap across lines (`box-decoration-break: clone`) and neighbors that paint over the ring (`z-index` when focused).
- `focus-forced-colors`, `focus-design-system` and `focus-review` follow the new guidance, with new review checks for first-frame focus, wrapped links and layout shifts.

## 0.1.0 - 2026-12-16

First release: the core `focus` skill and the indicator, forced colors, not obscured, management, composite, creative, design system and review skills, with CSS, Tailwind and shadcn/ui references.
