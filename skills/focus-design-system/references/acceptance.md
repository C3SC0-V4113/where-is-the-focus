# Acceptance criteria for a component's focus

A component is done when every line is true. Use it as a pull request checklist and as the definition of done in the design system.

## Visible

- [ ] There is a documented Focus variant and the code matches it.
- [ ] The indicator uses the focus tokens (no literal color, width or offset).
- [ ] The indicator has 3:1 against every surface where the component appears, in light and dark (1.4.11).
- [ ] The change between focused and unfocused has 3:1 and does not depend on hue alone.
- [ ] It is distinguishable from hover.
- [ ] Text that changes color keeps 4.5:1, including halfway through a transition.
- [ ] The indicator is complete on the first frame: no transition on the focused state, and no `transition-all`.

## Shown only when needed

- [ ] Buttons, links and controls use `:focus-visible`; only text fields and the skip link use `:focus`.
- [ ] Clicking a button or a link with the mouse does not show the ring; Tab does.
- [ ] After opening and closing a modal, menu or popover with the mouse, no `:focus` rule leaves a ring on the trigger. One that the browser shows through `:focus-visible` is correct.

## Robust

- [ ] A transparent outline sits under any focus that is not an outline.
- [ ] It is visible with `forced-colors: active`, text included.
- [ ] Nothing clips it: no `overflow` ancestor cuts the ring or its decorations.
- [ ] Nothing covers it: sticky elements do not hide it with Tab or Shift+Tab, and `scroll-padding` and `scroll-margin` are set.
- [ ] Decorations drawn outside the control do not cover neighbor content (checked with the neighbor open).
- [ ] It survives 200% text and 320 px width.

## Behavior

- [ ] The component takes one Tab stop (composite components) or the right number.
- [ ] Focus goes where the pattern says when it opens, closes or deletes.
- [ ] No large container keeps a permanent `tabindex`.
- [ ] Animations stop under `prefers-reduced-motion`.

## Evidence

Attach to the pull request: a screenshot of the focused state in light, dark and forced colors, and the contrast numbers. Where the project has end-to-end tests, assert the computed outline, the ring colors and the absence of clipping rather than only taking a screenshot.
