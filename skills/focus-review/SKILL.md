---
name: focus-review
description: Audits the focus states of a screen, a component or a project and returns a report ordered by severity with fixes in the project's stack. User-invoked.
license: MIT
disable-model-invocation: true
---

# Focus review

A complete focus review. Use `focus` to detect the stack and the sibling skills as the source of the rules; this skill only orders the work and the report. If one of them is not installed, detect the stack yourself, apply the checklist with WCAG and the ARIA Authoring Practices, and say which skill was missing.

## 1. Scope

Infer the screen, flow or component from the request and say so up front. Review everything the user asked for. In a large scope, start with shared tokens, global styles and base components, because one cause there explains many symptoms, then go flow by flow. If something is left unreviewed, name it and say why. Never imply you reviewed what you did not see.

## 2. Reconnaissance

- Stack (CSS, Tailwind v3 or v4, shadcn/ui).
- The project's focus token, if it exists (`--focus-*`, `--ring`, `@theme`).
- Fixed elements (headers, banners, chats), modals, composite components and scrolling regions in scope.
- Large containers with a `tabindex` (`<main>`, wrappers).
- Effects that hide text (`color: transparent`) and indicators drawn outside their control.

## 3. Walkthroughs

1. **Keyboard:** Tab and Shift+Tab through the whole scope; open and close with Enter and Esc; arrows in composite components.
2. **Mouse:** click buttons and links, open and close modals. Clicking a button or a link must not show the ring. After a modal closes, a ring that comes from `:focus-visible` is correct; one that comes from `:focus` is a finding. Click inside the content, then press Tab: focus should continue from the click.
3. **High contrast:** repeat the keyboard walkthrough with `forced-colors: active` emulated. Compare each selected control with an unselected one: they must look different.
4. **Backgrounds:** measure the indicator against each background where it appears, in light and dark.
5. **Stress:** 320 px wide and 200% text, to catch fixed `scroll-padding` and clipped rings.

Without a browser, review the code and mark the walkthroughs "Not verified".

## 4. Rules

Apply the list in [references/checklist.md](references/checklist.md). Each item says which skill owns the rule and the fix.

## 5. Report

Use the format in [references/report-format.md](references/report-format.md). One root cause is one finding with all its locations; that keeps the report short without hiding anything. Report every finding; similar `LOW` ones can share a row that lists all their locations. A short report or one with no findings is a valid result.

Do not edit code unless the user asks to apply the fixes.
