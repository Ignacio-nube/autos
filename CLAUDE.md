# CLAUDE.md

This is an agent skills workspace managed via the `npx skills` CLI ecosystem.

## Skill management commands

- `npx skills find [query]` — search for skills by keyword
- `npx skills add <owner/repo@skill>` — install a skill (`-g` for global, `-y` to skip prompts)
- `npx skills check` — check for updates
- `npx skills update` — update all installed skills
- `npx skills init <name>` — create a new skill

Browse available skills at https://skills.sh/

## Directory structure

- `.agents/skills/<name>/SKILL.md` — installed skill definitions (source of truth)
- `.claude/skills/<name>` — symlinks to `.agents/skills/<name>` (consumed by Claude)
- `skills-lock.json` — lockfile tracking installed skills, their source repos, and content hashes
