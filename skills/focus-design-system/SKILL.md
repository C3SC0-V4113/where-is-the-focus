---
name: focus-design-system
description: Turns focus into a design system state (tokens, a Focus variant in Figma, acceptance criteria) and prepares the arguments for the team. Use it with designers, design systems, or when someone has to be convinced.
license: MIT
---

# Focus in the design system

When focus lives in the design system, it stops being "the ugly box the developer adds" and becomes one more state of the component, next to hover and pressed. Design approves it once and it is not argued screen by screen.

This skill has no component code. To implement it, use `focus-indicator` or `focus-creative` with your stack's reference.

| You need                                                             | Reference                                            |
| -------------------------------------------------------------------- | ---------------------------------------------------- |
| Define the focus tokens (W3C DTCG format), including the double ring | [references/tokens.md](references/tokens.md)         |
| Bring focus into Figma: variants, effect styles, modes, annotations  | [references/figma.md](references/figma.md)           |
| Decide whether a component's focus is done (acceptance criteria)     | [references/acceptance.md](references/acceptance.md) |
| Answer objections and propose the change to the team                 | [references/team.md](references/team.md)             |

## Principles

- **Three core tokens and one global rule.** Color, width and offset, plus the inner band color (and an on-dark color) if you use a double ring. Defining them once costs less than fixing screen by screen after an audit.
- **One color per surface.** The focus color needs 3:1 against every surface where it appears. If the brand is dark, you need a variant for dark surfaces (`focus.color-on-dark`).
- **Every interactive component has its documented Focus variant**, even if it is identical to the base ring.
- **Focus is not hover.** They can look alike, but they have to be distinguishable. See `focus-creative`.
- **A transparent outline is part of the spec.** Any focus drawn as a shadow, fill or pseudo-element ships with a transparent outline for high contrast mode (`focus-forced-colors`). Put it in the token documentation, not only in the code.
- **Name the tokens once.** Design, code and docs use the same names: `focus.color` becomes `--focus-color` in CSS and `--color-focus` in a Tailwind v4 `@theme`. `focus-indicator` and `tokens.md` use these.
- **Solve the aesthetic complaint first** and keep the norm as backup. "It is for accessibility" is true, but it does not answer what bothers people.

## Order of work

For a full rollout, each step feeds the next. For a single request, such as only the tokens or only the arguments, go straight to that step.

1. Audit what exists: which components lack focus, which use `:focus`, which lose it in forced colors. For a full report, suggest that the user runs `/focus-review` (`/focus:focus-review` as a plugin); only the user can start it.
2. Define tokens and the global rule (`tokens.md`).
3. Draw the Focus variant in Figma on every interactive component (`figma.md`).
4. Implement with `focus-indicator` (ring) or `focus-creative` (integrated patterns).
5. Gate it with the acceptance criteria (`acceptance.md`) and put a visual check on components in CI where possible.
6. Present it to the team with the answers in `team.md`.
