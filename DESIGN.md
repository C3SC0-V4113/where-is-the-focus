# Design Standard

This file is the UI/UX source of truth for this app.

## Principles

- Treat this as an editorial page for long-form reading, with a column around 66ch and serif Literata prose.
- Make the labs the product surface: dense, calm, and easy to scan.
- Treat visible focus as a first-class requirement: show it only with `:focus-visible`, maintain at least 3:1 contrast against its background, and respect `forced-colors`. Controls keep the `focus-ring` double ring; text, badges, the index and the header logo use the designed gestures below, built into each component.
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

| Element                                                                                       | Gesture                                                                                                                                                                     | Where it lives                                                                                                                                 |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Buttons, radios, switches, checkboxes, sliders, tabs, theme toggle, skip link                 | Double ring (`focus-ring`)                                                                                                                                                  | `global.css` base                                                                                                                              |
| Links inside prose and answers, "More:" lines, rule titles, footer links, the language switch | Marker: solid `--brand` fill, `--brand-foreground` text, no underline, `box-decoration-break: clone`, 1px bleed. Flipped (pale fill, blue text) on the blue closing section | `TextLink` in `src/components/common/text-link.tsx`, classes in its `cva`                                                                      |
| Linked WCAG badges                                                                            | Badge: the badge's own state colors swapped (text becomes fill, fill becomes text)                                                                                          | `ComplianceBadge` with `href` and `hiddenLabel`, in `compliance-badge.tsx`: the link, its group, outline and swap are all inside the component |
| Index rows                                                                                    | Point: the number turns into a `--brand` square and a 3px line runs under the row; the square's width is reserved at rest                                                   | `focus-visible:` and `group-focus-visible/toc:` classes in `home-intro.astro`                                                                  |
| Header logo, FAQ questions (and anything that needs a frame)                                  | Viewfinder: four corners                                                                                                                                                    | `focus-corners` utility, `global.css`                                                                                                          |

Rules every gesture follows:

- Tailwind first. Focus lives in the component, as classes: in `src/components/ui/` for shadcn primitives (the accordion trigger, tabs and toggle already carry theirs) and in `src/components/common/` for ours. Do not add a stylesheet rule or a `data-` attribute that a call site must remember to set; the component decides how it focuses.
- Use CSS files only for what classes cannot express legibly: keyframes, multi-gradient utilities such as `focus-corners`, and lab scenarios. A gesture that fits in a `cva` base or a variant stays there.
- After a shadcn CLI update of a `ui/` file, review the diff and keep our focus classes; the update does not know about them.
- Complete on the first frame. No transition or animation on appearance, not even color or background, and no `transition-all` that would catch the ring. Tabs and toggles use `transition-surface`, which limits them to color and background.
- Only `:focus-visible`; a mouse click shows nothing.
- Layout never moves: focus changes paint only, never size, padding or weight.
- State must survive forced colors as well as focus: components in `src/components/ui` paint what is selected or filled with `Highlight`, outline their tracks, and hide spare transparent borders with `Canvas`.
- A transparent outline stays underneath, and under `forced-colors: active` every gesture draws a 3px `Highlight` outline while text stays readable. Gestures built from classes set it beside the gesture (`forced-colors:focus-visible:outline-highlight`, with `forced-colors:focus-visible:shadow-reset` where they paint a shadow); the viewfinder only hides its corners and takes the outline from the base rule in `global.css`.
- At least 3:1 against the surface it sits on, and 4.5:1 for text inside the gesture. In dark mode `--brand` against the page measures 3.34:1; do not use a darker brand for a fill.
- Distinct from hover (hover only underlines or tints, and only on hover-capable pointers) and from the current state (`aria-current` is a thin underline, never a fill). When a parent or a state class sets a color on the same element, make the focus color win with `not-focus-visible:` on the other state rather than a stronger selector.
- Pick the link component by what the link is. `TextLink` for links made of words: they wrap across lines and stay underlined or otherwise distinguishable. `Button` with `variant="link"` for an action or a standalone control that should look like a link. `ComplianceBadge` with `href` (and `hiddenLabel` for the screen-reader text) for a badge that links; callers pass no focus classes. `TextLink` does not extend the button's link variant because the button base brings `whitespace-nowrap`, a fixed height, padding and `select-none`, which break wrapped text.
- Render text links with `TextLink`, never a raw `<a>` with the Marker: a unit test fails if a file under `src` carries `data-focus="marker"` or `focus-visible:box-decoration-clone` outside `text-link.tsx`. Labs and gallery demos keep their own focus, since that focus is the lesson.

## Lint Enforcement

The `lint` script enforces these rules with `@shadcn/lint`, and each error points back to this file:

- `shadcn/no-restyle`: disabled because primitives in `src/components/ui/` can be adapted locally when the design requires it; prefer modifying the base over creating one-use variants.
- `shadcn/no-raw-colors`: use semantic tokens instead of raw palette colors such as `bg-pink-500`.
- `shadcn/no-arbitrary-values`: stay on the theme scale instead of arbitrary values such as `p-[13px]`; the rule uses a concrete `allow` list, with a justification for each class.
- `shadcn/no-inline-styles`: do not use inline styles or `<style>` elements in components.
- `shadcn/require-static-classes`: keep component classes readable by the linter; do not interpolate them, as in `bg-${color}`.
- `shadcn/no-unknown-classes`: only use classes Tailwind can generate.

Fix a violation with a token, variant, or size from the design system, and add one to the component only when the design calls for it. Do not disable the rules.

## Motion

- Use subtle transitions only when they clarify state.
- Respect reduced-motion preferences for non-trivial animation.
