# Design Standard

This file is the UI/UX source of truth for this app.

## Principles

- Treat this as an editorial page for long-form reading, with a column around 66ch and serif Literata prose.
- Make the labs the product surface: dense, calm, and easy to scan.
- Treat visible focus as a first-class requirement: show it only with `:focus-visible`, maintain at least 3:1 contrast against its background, and respect `forced-colors`. Controls keep the `focus-ring` double ring; text, badges, the index and the header logo use the designed gestures below.
- Use semantic tokens from `src/styles/global.css`; add new tokens in the PR that first uses them.
- Keep each lab's scenario colors scoped to that lab in OKLCH, without theme variants.
- Register only colors consumed by utilities in `@theme` in the feature stylesheet; keep `global.css` for semantic tokens.
- Build lab specimens with `SpecimenButton`.
- Initialize `.dark` before first paint from `foco-theme` or system preference, and persist explicit theme choices under `foco-theme`.
- Self-host latin-only Fontsource assets without requests to third parties: Archivo for display headings, Literata for prose, Geist for interface text, and Geist Mono for code.
- Keep loading, empty, error, and partial-data states explicit.
- Make controls accessible, keyboard reachable, and clearly labeled.

## Components

- Use shadcn primitives before custom markup.
- Use lucide icons for icon buttons and provide accessible labels.
- Use tables for detailed records, cards for repeated metrics, and charts only when they answer a clear comparison question.
- Do not nest cards inside cards.

## Sections and labs

Compose focus sections from the Astro parts in `src/components/focus/section/`: `Section` contains `SectionHeader`, `SectionEyebrow` and `SectionTitle`, followed by `SectionIntro` or `SectionMore` as needed. Give the title an ID and reference it with the section's `aria-labelledby`. Use `SectionTitle as="h1"` inside `SectionHeader` when the page needs a top-level heading.

Compose each lab with `Lab`, `LabHeader`, `LabTitle`, `LabTask` and `LabBody` from `src/components/focus/lab/`. Place the task and interactive content in their respective slots; the title supplies its decorative indicator. Use semantic tokens and `src/styles/focus.css` with `[data-slot=…]` selectors for values outside the design scale. Add only nonconflicting classes through `class`; see [ADR 0001](docs/adr/0001-section-and-lab-composition.md) for the rationale.

## Focus

The ring is the default, not the only answer. Pick the gesture by what the element is:

| Element                                                                                       | Gesture                                                                                                                                                                     | Where it lives                                           |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Buttons, radios, switches, checkboxes, sliders, tabs, theme toggle, skip link                 | Double ring (`focus-ring`)                                                                                                                                                  | `global.css` base; shadcn primitives in `focus.css`      |
| Links inside prose and answers, "More:" lines, rule titles, footer links, the language switch | Marker: solid `--brand` fill, `--brand-foreground` text, no underline, `box-decoration-break: clone`, 1px bleed. Flipped (pale fill, blue text) on the blue closing section | `data-focus="marker"`, `focus.css`                       |
| Linked WCAG badges                                                                            | Badge: the badge's own state colors swapped (text becomes fill, fill becomes text)                                                                                          | `data-focus="badge"` plus `data-compliance`, `focus.css` |
| Index rows                                                                                    | Point: the number turns into a `--brand` square and a 3px line runs under the row; the square's width is reserved at rest                                                   | `data-slot="toc-link"`, `focus.css`                      |
| Header logo, FAQ questions (and anything that needs a frame)                                  | Viewfinder: four corners, the same as the accordion                                                                                                                         | `focus-corners` utility, `global.css`                    |

Rules every gesture follows:

- Complete on the first frame. No transition or animation on appearance, not even color or background, and no `transition-all` that would catch the ring. The site stylesheet (`focus.css`) limits the shadcn primitives to color and background transitions (input keeps `transition-colors`, radio has none, the accordion trigger has none); `src/components/ui` is not edited for focus.
- Only `:focus-visible`; a mouse click shows nothing.
- Layout never moves: focus changes paint only, never size, padding or weight.
- A transparent outline stays underneath, and under `forced-colors: active` every gesture draws a 3px `Highlight` outline while text stays readable.
- At least 3:1 against the surface it sits on, and 4.5:1 for text inside the gesture. In dark mode `--brand` against the page measures 3.34:1; do not use a darker brand for a fill.
- Distinct from hover (hover only underlines or tints, and only on hover-capable pointers) and from the current state (`aria-current` is a thin underline, never a fill).
- Keep the styles in one place and choose them with the attribute; never repeat them link by link. Labs and gallery demos keep their own focus, since that focus is the lesson.

### shadcn primitives

`src/components/ui` holds the files byte for byte as the shadcn CLI delivers them, so a CLI update never erases our focus and anyone can copy a primitive with its design system. Focus and state fixes live in the last block of `src/styles/focus.css`, keyed by the `data-slot` each primitive already sets:

- The ring (the same double ring as `global.css`), the transition list (color and background), forced-colors outlines and checked/unchecked colors, the accordion's viewfinder corners (`focus-corners`), the slider thumb's ring and the code block's inner outline are written there once. The controls that draw the double ring share one list; tabs, accordion, slider, code block and alert dialog each have a small block of their own for what is specific to them.
- The block sits in `utilities`, after Tailwind's output, so it beats the primitives' own `outline-none`, `focus-visible:ring-*` and `transition-all`. A component that renders a primitive under another `data-slot` (`AlertDialogAction`, `CodeBlockCopyButton`) is named in the list too.
- An element that draws its own focus carries a `data-focus` attribute and is skipped by that block. It must also drop the primitive's ring with `outline-hidden focus-visible:ring-0` (tailwind-merge removes the originals), as the gallery input does.
- Product behavior goes in a wrapper in `src/components/common` or `src/components/focus`, never in `ui/`. The unit test `tests/unit/ui-primitives.test.ts` pins each `ui/` file to the SHA-256 of the CLI version, so any hand edit fails; after a legitimate CLI update, review the diff and record the new hash.
- This rule takes precedence over the `shadcn-component-boundaries` skill, whose rule 9 advises adding a variant to the primitive. That skill is reinstalled from another repository, so it is not edited here: in this project a variant goes in a wrapper, and focus and state fixes go in `focus.css`.

## Lint Enforcement

The `lint` script enforces these rules with `@shadcn/lint`, and each error points back to this file:

- `shadcn/no-restyle`: disabled, but `src/components/ui/` is not edited either: it stays as the shadcn CLI delivers it. Focus and state fixes go in `src/styles/focus.css` (see "shadcn primitives" above) and product behavior in wrappers under `src/components/common` or `src/components/focus`.
- `shadcn/no-raw-colors`: use semantic tokens instead of raw palette colors such as `bg-pink-500`.
- `shadcn/no-arbitrary-values`: stay on the theme scale instead of arbitrary values such as `p-[13px]`; the rule uses a concrete `allow` list, with a justification for each class.
- `shadcn/no-inline-styles`: do not use inline styles or `<style>` elements in components.
- `shadcn/require-static-classes`: keep component classes readable by the linter; do not interpolate them, as in `bg-${color}`.
- `shadcn/no-unknown-classes`: only use classes Tailwind can generate.

Fix a violation with a token, variant, or size from the design system, and add one to a wrapper in `src/components/common` or `src/components/focus` only when the design calls for it, never to `src/components/ui`. Do not disable the rules.

## Motion

- Use subtle transitions only when they clarify state.
- Respect reduced-motion preferences for non-trivial animation.
