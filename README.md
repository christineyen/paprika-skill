# paprika-skill

[![Built with Claude Code](https://img.shields.io/badge/Built_with-Claude_Code-D97757?logo=claude)](https://claude.ai/code)
![Certified Shovelware](https://img.shields.io/badge/Certified-Shovelware-ff6b6b)

CLI tools for browsing and filtering your [Paprika Recipe Manager](https://www.paprikaapp.com/) collection. Designed as an [Agent Skill](https://agentskills.io) so AI assistants can help you find and suggest recipes conversationally.

Read-only and offline -- works entirely from a `.paprikarecipes` export file. Zero runtime dependencies; just needs Node.js.

## Quick start

```bash
git clone https://github.com/cyen/paprika-skill.git
cd paprika-skill

# Export your recipes from Paprika 3:
#   File > Export > All Recipes > save as .paprikarecipes

export PAPRIKA_EXPORT_PATH="~/recipes.paprikarecipes"

node dist/cli/load-recipes.js --search chicken --sort rating
```

No `npm install` needed -- `dist/` ships pre-compiled.

## CLI tools

Both tools output JSON to stdout, errors to stderr.

### load-recipes

```bash
# All recipes (compact summaries)
node dist/cli/load-recipes.js

# Highly-rated dinner recipes
node dist/cli/load-recipes.js --min-rating 4 --categories Dinner --sort rating

# Full details for a specific recipe
node dist/cli/load-recipes.js --search "Stir Fry" --format full --limit 1

# Only favorites
node dist/cli/load-recipes.js --favorites-only --sort cook_time
```

| Flag | Default | Description |
|------|---------|-------------|
| `--export <path>` | `$PAPRIKA_EXPORT_PATH` | Path to `.paprikarecipes` file |
| `--min-rating <n>` | -- | Minimum rating (0-5) |
| `--categories <names>` | -- | Comma-separated category filter |
| `--favorites-only` | false | Only favorited recipes |
| `--search <text>` | -- | Search name, ingredients, notes, description |
| `--limit <n>` | -- | Max recipes to return |
| `--sort <field>` | `name` | `name`, `rating`, `created`, or `cook_time` |
| `--format <type>` | `summary` | `summary` or `full` |

### check-freshness

```bash
node dist/cli/check-freshness.js
```

Reports whether the export is stale (>7 days since last load). Run this first.

## Using as an agent skill

The `SKILL.md` file describes the tool interface for AI agents ([OpenClaw](https://agentskills.io) / nanobot format). Point your agent's skill directory at this repo or use the packaging script:

```bash
./package.sh          # produces skill.zip (~8KB)
```

The zip contains only what's needed to run: `dist/`, `SKILL.md`, and a minimal `package.json`. No `node_modules`, no source, no tests.

## Development

```bash
npm install           # dev deps only (typescript, vitest)
npm run build         # compile src/ to dist/
npm test              # run unit tests
npm run test:coverage # coverage report
npm run typecheck     # type check without emitting
```

## How it works

A `.paprikarecipes` file is a ZIP archive of gzip-compressed JSON files (one per recipe). The export reader parses the ZIP central directory in memory and decompresses each entry -- no temp files, no shell commands.

## License

MIT

---

> This codebase was written with [Claude Code](https://claude.ai/code). See git log for `Co-Authored-By` attributions on each commit.
