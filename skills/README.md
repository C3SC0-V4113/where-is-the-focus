# Focus skills

Agent skills for visible, accessible focus states under WCAG 2.2, with examples in CSS, Tailwind and shadcn/ui. They are the written companion to [Where is the focus?](https://where-is-the-focus.cescovalledev.workers.dev).

`focus` is the core: it detects the stack, picks the right skill and enforces the shared rules. Each skill loads only the reference for the stack your project uses (`references/css.md`, `references/tailwind.md` or `references/shadcn.md`).

## Skills

- [**focus**](focus/SKILL.md): the core. Detects the stack, routes to the right skill and enforces the rules that never bend.
- [**focus-indicator**](focus-indicator/SKILL.md): **`:focus-visible`**, **single or double rings**, **3:1 contrast**, **linked images** and indicators drawn outside the control.
- [**focus-forced-colors**](focus-forced-colors/SKILL.md): visible focus in Windows **high contrast mode**, including text that must come back and selected states that must not vanish.
- [**focus-not-obscured**](focus-not-obscured/SKILL.md): **sticky headers**, **banners** and **overflow** that cover or clip focus, with measured `scroll-padding`.
- [**focus-management**](focus-management/SKILL.md): **modals**, **view changes**, **deletions**, **skip links** and **scrolling regions**.
- [**focus-composite**](focus-composite/SKILL.md): **roving tabindex** and **aria-activedescendant**.
- [**focus-creative**](focus-creative/SKILL.md): 14 focus patterns **beyond the ring**.
- [**focus-design-system**](focus-design-system/SKILL.md): **tokens**, **Figma**, **acceptance criteria** and **arguments for the team**.
- [**focus-review**](focus-review/SKILL.md): an audit with a report ordered by severity. User-invoked: `/focus-review`.

## Structure

```
skills/
  focus/SKILL.md                      core
  focus-indicator/
    SKILL.md
    references/css.md · tailwind.md · shadcn.md
  focus-forced-colors/      references/css.md · tailwind.md
  focus-not-obscured/       references/css.md · tailwind.md
  focus-management/         references/css.md · tailwind.md
  focus-composite/          references/css.md · tailwind.md
  focus-creative/           references/css.md · tailwind.md
  focus-design-system/      references/tokens.md · figma.md · acceptance.md · team.md
  focus-review/             references/checklist.md · report-format.md
```

## Install

With the [skills CLI](https://skills.sh):

```bash
npx skills add C3SC0-V4113/where-is-the-focus                       # all of them
npx skills add C3SC0-V4113/where-is-the-focus --skill focus-creative  # just one
```

In Claude Code, as a plugin:

```text
/plugin marketplace add C3SC0-V4113/where-is-the-focus
/plugin install focus@focus
```

Or copy the folders in `skills/` into your project's `.claude/skills/`. Installed with the skills CLI or copied, they are invoked as `/focus`, `/focus-review` and so on; installed as a plugin, they are namespaced (`/focus:focus-review`).

## Updates

See the [changelog](CHANGELOG.md) for what changed in each version. With the skills CLI, run `npx skills update`. As a Claude Code plugin, run `/plugin marketplace update focus`, then `claude plugin update focus@focus`. Copied folders must be copied again.

## Tailwind versions

Examples use Tailwind v4 syntax. Where v3 differs, each Tailwind reference says how; the v3 table in `focus-indicator/references/tailwind.md` lists the renames (`outline-hidden` and `outline-none`, ring widths, arbitrary values).

## License

The skills are released under the [MIT License](LICENSE). Each skill folder carries its own copy of the license, so a single-skill install or a manual copy keeps the notice. Issues and pull requests that improve them are welcome.
