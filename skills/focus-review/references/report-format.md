# Report format

## Scope

One line with what was reviewed, the detected stack and what was left out.

## Coverage

| Area                     | Status                  | Evidence                         |
| ------------------------ | ----------------------- | -------------------------------- |
| Indicator                | Reviewed / Not verified | Files, components or walkthrough |
| High contrast            | …                       | …                                |
| Covered or clipped focus | …                       | …                                |
| Focus management         | …                       | …                                |
| Composite components     | …                       | …                                |

## Findings

Ordered by severity and, within each, by how many places it reaches.

| Severity | Finding                                                 | Criterion | Where                      | Before                                       | After                                                                                                                    |
| -------- | ------------------------------------------------------- | --------- | -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| HIGH     | The primary button shows no focus in high contrast mode | 2.4.7     | `components/ui/button.tsx` | `outline-none ring-3` from the shadcn button | drop `outline-none` and the ring classes in the component, or add a global `:focus-visible` rule (see `focus-indicator`) |

- **HIGH:** prevents knowing where focus is, or loses it (no indicator, invisible in high contrast, completely covered, lost after closing or deleting), or, in high contrast, hides text or which option is selected.
- **MEDIUM:** makes focus harder to follow (low contrast on one background, a clipped ring, no way to skip repeated blocks), or a track that disappears in high contrast while its value is still written as text.
- **LOW:** isolated polish, such as a doubled divider in high contrast.

The **After** is written in the project's stack and, where it helps, is a deletion before an addition.

## Verification

Which walkthroughs and commands were run and what stayed "Not verified".

## Verdict

`Approved`, `Approved with changes` or `Changes required`, with one sentence of reasoning.
