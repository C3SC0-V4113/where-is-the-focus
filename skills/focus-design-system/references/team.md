# Answering the team

It works best to solve the aesthetic complaint first and keep the standard as a backup.

## Common objections

**"It looks ugly when I close the modal."**
They are right, and it gets fixed. With `:focus-visible`, someone who opens and closes the modal with the mouse stops seeing that ring in almost every case (Safari can still show it with a native `<dialog>`). It shows when the keyboard is used, which is exactly when it is needed.

**"The box breaks the images."**
Focus can be the same hover effect they already approved, with an underline or a brand border. It does not have to be a blue rectangle.

**"The ring looks ugly."**
The browser's is not designed for any brand. One designed with the system's colors, radius and gap blends in the same way hover does.

**"Our users do not use a keyboard."**
Analytics cannot detect it. Keyboard users include people with temporary or permanent injuries, screen reader, switch and voice control users, anyone filling in a form quickly, and your own QA team. Without visible focus, the site is broken for them.

**"Is it mandatory?"**
2.4.7 is level AA, the one regulations require. In the EU, the European Accessibility Act has applied since June 2025 and points to EN 301 549 (WCAG AA). In the US, ADA lawsuits routinely cite WCAG AA. Removing focus is one of the most repeated failures in audits.

**"Let's remove it with `outline: none` and be done."**
That is the only option that fails outright. With `:focus-visible` the visual result for the mouse is identical, without the risk.

**"Isn't changing the button color enough?"**
Only if the change reaches 3:1 against the previous state and does not depend on hue alone. A 10% tint or a soft shadow does not get there.

**"Our `<main>` needs a tabindex for the skip link."**
It does not need a permanent one, and that costs something: a click inside a permanently focusable `<main>` focuses it, and in Chromium the next Tab then goes to its first focusable element. A plain `#content` anchor already moves the sequential navigation starting point. If the target must take focus, make it focusable only for the jump. See `focus-management`.

**"The corners / the frame overlaps the next element."**
Then shrink it or draw it inside. A decoration outside the control has to be checked against its neighbors; it is a design bug, not a reason to remove focus.

**"We have no time."**
It is three core tokens and one global rule. It costs less than fixing screen by screen after an audit.

## Message ready to send

> I propose changing how we show focus: it will stop appearing on buttons and links when someone clicks with the mouse, and will show when navigating by keyboard. The browser decides in between, for example after a modal closes. We will also turn it into a design state, with the brand color and in the same language as hover, instead of the browser's default box. That solves what bothers us visually and supports what WCAG 2.2 AA asks about focus (criteria 2.4.7, 2.4.11 and 1.4.11), which we will check component by component.

Adapt it to the team's tone and name the specific component that triggered the complaint.
