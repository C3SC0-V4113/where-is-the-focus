# ADR 0001: Compose focus sections and labs with Astro slots

Status: Accepted

Date: 2026-12-11

## Context

The guide repeats the same section headings, prose and lab frames around different content and React islands. Copying this markup makes visual changes and accessible relationships easy to apply inconsistently. These are product-owned structures, rather than registry primitives.

## Decision

Use small Astro components in `src/components/focus/section/` and `src/components/focus/lab/`. Each part owns its element, base classes and descriptive `data-slot`, and accepts content through a slot. Callers compose the parts explicitly and keep heading IDs and `aria-labelledby` in sync. React islands remain inside the Astro lab body; they do not need duplicate React frames.

Each part uses Astro's `class:list` to combine its base classes with an optional caller `class`. Unlike `cn`, which would run at build time here rather than in the browser, `class:list` does not resolve conflicting Tailwind utilities. Callers may add nonconflicting classes; change the shared component when its base design must change. Values outside the design scale and complex nested rules stay in `src/styles/focus.css`, scoped to `data-slot` selectors. The `ui/` directory remains reserved for registry primitives.

## Alternatives

- Keep copying markup: no abstraction, but repeated structures and accessibility references can drift.
- Use a single component with boolean options: fewer imports, but hides which pieces exist and makes combinations harder to maintain.
- Duplicate the frames in React: unnecessary client-side code and two implementations to keep aligned.

## Consequences

Shared changes reach all compositions, while slots preserve content and ordering. Authors must select and import the parts and keep accessible IDs aligned. `data-slot` provides a stable selector for styles and tests; adding a conflicting caller class is not a supported override. Feature-specific values outside the design scale still require maintained CSS.
