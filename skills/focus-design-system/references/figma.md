# Focus in Figma

1. **A Focus variant on every interactive component**, next to Default, Hover and Pressed. If the component has a Selected state, also add Selected + Focus. Add Disabled only to say it has no focus.
2. **The ring as a reusable effect style**: two spread shadows with no blur. For example, 3 px of the `gap` color and 6 px of the focus color. That way it looks the same as the code's `box-shadow`. Name the style `Focus/Ring` and the on-dark version `Focus/Ring on dark`.
3. **Figma variables** linked to the focus tokens (`focus/color`, `focus/gap`, `focus/width`, `focus/offset`), with a light and a dark mode. Use the same names as the tokens in code.
4. **Test the state on every background** where the component lives: light, dark, brand color and photo. A single ring that works on white can vanish on the brand.
5. **If focus is not a ring** (a line, a fill, a frame), document in the variant what changes and why it has 3:1 against the Default state. If it animates (a sweep, a growing line), document the midpoint contrast too.
6. **Annotate the variant** that in code it carries a transparent outline for high contrast mode, so nobody deletes it during implementation. Add the forced-colors note: "text, outlines and border presence survive; shadows, fills and color-only changes do not".
7. **If anything is drawn outside the component** (corners, a frame, a large offset), draw the neighbor next to it (the next card, an open panel) and show that it does not cover content. Annotate the scroll margin it needs.
8. **Compare with Hover** side by side in the same frame, so the two states are visibly different.
9. **Prototype with the keyboard**: wire Tab order and arrow keys on composite components, so the review is not limited to static frames.
10. **Library hygiene**: publish the effect styles and variables in the library, not in a page of a file, so components pick up changes.
