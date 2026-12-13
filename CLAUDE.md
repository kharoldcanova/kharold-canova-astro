@AGENTS.md
@DESIGN.md

## Claude Code

- The instructions above (AGENTS.md and DESIGN.md) are the project rules. If something here conflicts with them, they win.
- Current work: `openspec/changes/migrate-to-astro/`. Start each session with
  `openspec status --change migrate-to-astro --json` and continue from the first unchecked task.
- OpenSpec commands are available as `/opsx-apply`, `/opsx-propose`, `/opsx-explore` (thin wrappers over
  `.opencode/commands/`). Adding portfolio content: `/portfolio-add <repo-url>`.
- Work one task group at a time and commit it as a reviewable unit (skill `work-unit-commits`).
- Before saying a task is done, run `npm run check && npm run test && npm run build` and report the result.
