# Checklist

| #   | Check                                                                                                                                             | Criterion      | Skill                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | --------------------- |
| 1   | I walked through everything with Tab and always knew where focus was                                                                              | 2.4.7          | `focus-indicator`     |
| 2   | There is no `outline: none` / `outline-none` without a replacement                                                                                | 2.4.7          | `focus-indicator`     |
| 3   | Buttons and links use `:focus-visible` (except text fields and the skip link)                                                                     | n/a            | `focus-indicator`     |
| 4   | The indicator has 3:1 on every background, in light and dark                                                                                      | 1.4.11         | `focus-indicator`     |
| 5   | Linked images are `display: block` and the ring follows the radius                                                                                | 2.4.7          | `focus-indicator`     |
| 6   | There is a transparent outline under any focus made with shadows, rings or fills                                                                  | 2.4.7          | `focus-forced-colors` |
| 7   | Focus shows with `forced-colors: active` emulated, and hidden text comes back with enough contrast                                                | 2.4.7 · 1.4.3  | `focus-forced-colors` |
| 8   | No header, banner or chat covers focus, with Tab or Shift+Tab; sticky offsets are measured (entirely hidden fails; partly covered is 2.4.12, AAA) | 2.4.11         | `focus-not-obscured`  |
| 9   | No `overflow` clips the rings (check tab lists and carousels); it fails when the ring can no longer be seen                                       | 2.4.7          | `focus-not-obscured`  |
| 10  | Indicators drawn outside the control do not cover neighbor content                                                                                | 2.4.7          | `focus-indicator`     |
| 11  | When a modal, menu or popover closes, focus returns to the trigger                                                                                | 2.4.3          | `focus-management`    |
| 12  | When the view changes, focus goes to the new heading                                                                                              | 2.4.3          | `focus-management`    |
| 13  | When something is deleted, focus goes to the next, the previous or the heading                                                                    | 2.4.3          | `focus-management`    |
| 14  | Repeated blocks can be skipped; if it is with a skip link, it shows when it receives focus                                                        | 2.4.1          | `focus-management`    |
| 15  | Every scrolling region can be focused and has a name                                                                                              | 2.1.1          | `focus-management`    |
| 16  | No large container (`<main>`, wrappers) keeps a permanent `tabindex`; Tab after a click continues from it                                         | 2.4.3          | `focus-management`    |
| 17  | Tabs, menus and lists take one Tab stop and are walked with arrows                                                                                | 2.1.1          | `focus-composite`     |
| 18  | With `aria-activedescendant`, the active option has a style and a high contrast rule                                                              | 2.4.7          | `focus-composite`     |
| 19  | There are no positive `tabindex` values                                                                                                           | 2.4.3          | `focus-management`    |
| 20  | If focus is not a ring, it changes with 3:1 and not by color alone                                                                                | 1.4.11 · 1.4.1 | `focus-creative`      |
| 21  | Any `color: transparent` effect is guarded by an exact-syntax `@supports`, checked by pixels in Firefox; text keeps contrast mid-transition       | 1.4.3 · 1.4.11 | `focus-creative`      |
| 22  | Focus is distinguishable from hover                                                                                                               | n/a            | `focus-creative`      |
| 23  | Focus animations respect `prefers-reduced-motion`                                                                                                 | 2.3.3 (AAA)    | `focus-creative`      |
| 24  | Each system component has its Focus variant                                                                                                       | n/a            | `focus-design-system` |
| 25  | Focus appears complete on the first frame: no transition when focused, no `transition-all`                                                        | n/a            | `focus-indicator`     |
| 26  | A link that wraps across lines keeps its fill complete (`box-decoration-break: clone`, prefix included)                                           | 2.4.7          | `focus-indicator`     |
| 27  | A neighbor's background does not paint over the ring (focused one raised)                                                                         | 2.4.7          | `focus-indicator`     |
| 28  | Focus does not shift the text: no bold, no inserted content without reserved space                                                                | n/a            | `focus-creative`      |
| 29  | No static text (paragraphs, headings) has `tabindex="0"`; scrolling regions may                                                                   | n/a            | `focus-management`    |
| 30  | With `forced-colors: active`, a selected, checked or active control can be told apart from an unselected one, and the cue has 3:1                 | 1.4.11         | `focus-forced-colors` |

Items with no criterion, or with an AAA one, are recommendations and never `HIGH`.
