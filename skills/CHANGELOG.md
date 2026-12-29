# Changelog

Changes to the focus skills. The version is the one in `.claude-plugin/plugin.json`.

## 0.2.4

- **No more "silent return"** (`focus-management`): the recipe that hid the ring after closing a dialog with the mouse is gone, because it could hide focus from people who use assistive technology or change devices. The browser decides. The acceptance criteria and team arguments no longer promise that the ring never shows after a mouse close.
- **WCAG criteria:** a clipped ring is 2.4.7, an element hidden behind something is 2.4.11 (partly covered, 2.4.12). The checklist also cites 1.4.3 for text lost in high contrast and 1.4.1 for color-only cues, and accepts any way of skipping repeated blocks, not only a skip link.
- **Tailwind examples:** every link has an `href`, so Tab reaches it, and linked images have a name.

## 0.2.3

Less restrictive where the agent can judge for itself, and no contradictions between skills. Prompted by Anthropic's [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/).

- `focus`: a missing sibling skill no longer stops the work, and the checks after a change match what the change affects.
- `focus-review`: no limit of 15 findings and no cutting the scope to one flow. Findings are still grouped by root cause.
- `focus-creative`: several examples instead of this site as the only one. `focus-indicator` gives general guidance instead of describing this site.
- `:focus` is allowed on the skip link everywhere, as `focus-management` already asked.
- Tab lists should wrap; when they have to scroll, there is a way to do it without clipping the ring, in high contrast too.
- `focus-design-system` suggests `/focus-review` to the user instead of starting it, which an agent cannot do.
- Severity is the same in every skill: in high contrast, text that disappears and a selected state that looks unselected are `HIGH`. New checklist item for selected states.

## 0.2.2

- **Text is not a Tab stop** (`focus-management`): why Tab skips paragraphs and headings in a screen reader, why `tabindex="0"` on text makes it worse, and what to do instead. Found by testing the site with Narrator.
- `focus-review` flags static text with `tabindex="0"` as a recommendation.

## 0.2.1

- **State in high contrast mode** (`focus-forced-colors`): selected states must stay visible, not only focus. New rules and CSS and Tailwind recipes for checked radios, active tabs, slider and progress tracks, and transparent borders that become visible. Found by testing the site in a real Windows contrast theme.
- `focus-review` checks selected states during the high contrast walkthrough.

## 0.2.0

Focus effects now appear complete on the first frame, and the shadcn/ui guidance now recommends editing the components, with a global rule as the alternative.

- **No half-drawn focus.** The focused state carries no transition. Only leaving or hover may animate. `transition-all`, `transition-shadow` and `transition-[color,box-shadow]` are called out because they animate the ring, and `transition-colors` must be paired with `transition-none` when focused.
- **Highlighter** (`focus-creative`, pattern 5) is now a plain fill with light text, instant in both directions. The sweep built with `color: transparent` and `background-clip: text` is gone because it broke in Firefox.
- **Marked row** (pattern 10) reserves the cursor's place and drops the bold, so the text never shifts.
- **Pattern 13** is renamed "Offset frame".
- **One language per site.** New guidance in `focus-creative` on choosing a few gestures by element type and keeping the ring for controls, plus rules for fills that must win over hover colors and for brand-colored surfaces.
- **shadcn/ui** (`focus-indicator`): two routes, choose one. Route A, the default, edits the components with Tailwind classes: each focusable component carries `focus-visible:focus-ring focus-visible:transition-none` (so a resting `shadow-xs` cannot erase the ring), drops `outline-none`, `ring-ring/50` and `transition-all`, and keeps the invalid ring off while focused. It has recipes for button, input, checkbox, tabs, Base UI and Radix sliders, menu items, input group, command and forced colors, tested against the new-york and nova registry classes. Route B is one global rule, outside any `@layer`, that targets the primitives by `data-slot`, for teams that do not want to edit `ui/`. Mixing them does not work.
- **New problems covered:** links that wrap across lines (`box-decoration-break: clone`) and neighbors that paint over the ring (`z-index` when focused).
- `focus-forced-colors`, `focus-design-system` and `focus-review` follow the new guidance, with new review checks for first-frame focus, wrapped links and layout shifts.

## 0.1.0 - 2026-12-16

First release: the core `focus` skill and the indicator, forced colors, not obscured, management, composite, creative, design system and review skills, with CSS, Tailwind and shadcn/ui references.
