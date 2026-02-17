# Paprika Recipe Browser CLI

CLI tools for browsing and filtering your [Paprika Recipe Manager](https://www.paprikaapp.com/) collection from the terminal.

Designed as an [Agent Skill](https://agentskills.io) so AI coding assistants (Claude Code, Gemini CLI, etc.) can help you find and suggest recipes conversationally.

## Setup

```bash
git clone <this-repo>
cd paprika-skill
npm install
```

**Prerequisites:** Node.js 18+, `npx tsx`

### Export file

Recipe browsing works offline from a `.paprikarecipes` export:

**Paprika 3 → File → Export → All Recipes** → save the `.paprikarecipes` file somewhere.

You can set the path as an env var to avoid passing `--export` every time:

```bash
export PAPRIKA_EXPORT_PATH="~/recipes.paprikarecipes"
```

---

## CLI Tools

All tools live in `src/cli/` and output JSON. Run with:

```
npx tsx src/cli/<tool>.ts [flags]
```

---

### load-recipes

Load and filter recipes from your `.paprikarecipes` export file.

```bash
# List all recipes (compact summaries)
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes

# Highly-rated dinner recipes
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --min-rating 4 --categories Dinner

# Search for chicken, sorted by rating
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --search chicken --sort rating

# Full details for a specific recipe
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --search "Stir Fry" --format full --limit 1

# Only favorites, sorted by cook time
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --favorites-only --sort cook_time
```

| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--export <path>` | string | `$PAPRIKA_EXPORT_PATH` | Path to `.paprikarecipes` file |
| `--min-rating <n>` | number | — | Minimum rating (0-5) |
| `--categories <names>` | string | — | Comma-separated category names |
| `--favorites-only` | flag | false | Only favorited recipes |
| `--search <text>` | string | — | Search name, ingredients, notes, description |
| `--limit <n>` | number | — | Max recipes to return |
| `--sort <field>` | string | `name` | Sort by: `name`, `rating`, `created`, `cook_time` |
| `--format <type>` | string | `summary` | `summary` or `full` |

**Summary output** (default):
```json
{
  "uid": "A1B2C3D4-...",
  "name": "Quick Chicken Stir Fry",
  "rating": 5,
  "categories": ["Dinner", "Quick Meals"],
  "cook_time": "15 min",
  "prep_time": "10 min",
  "total_time": "25 min",
  "servings": "4",
  "on_favorites": true,
  "created": "2023-06-15 12:00:00",
  "ingredient_count": 8
}
```

**Full output** includes ingredients text, directions, notes, source URL, etc.

---

### check-freshness

Check when your recipe export was last loaded.

```bash
npx tsx src/cli/check-freshness.ts
```

```json
{
  "isStale": true,
  "daysSinceUpdate": 12,
  "lastExportLoaded": "2024-01-03T10:30:00.000Z",
  "exportPath": "/Users/you/recipes.paprikarecipes",
  "recipeCount": 187
}
```

- `daysSinceUpdate: -1` means no export has ever been loaded.
- `isStale: true` when >7 days old.

---

## Typical workflow

```bash
# 1. Check if your export is fresh
npx tsx src/cli/check-freshness.ts

# 2. Browse recipes
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --min-rating 4 --categories Dinner --sort rating

# 3. Get full details for a recipe
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --search "Chicken Stir Fry" --format full --limit 1
```

---

## Error handling

All tools output JSON errors to stderr:

```json
{
  "error": true,
  "code": "MISSING_EXPORT",
  "message": "No export path provided. Use --export <path> or set PAPRIKA_EXPORT_PATH."
}
```

Error codes: `MISSING_EXPORT`, `EXPORT_READ_FAILED`

---

## Development

```bash
npm test              # run unit tests
npm run test:watch    # watch mode
npm run typecheck     # TypeScript check
npm run test:coverage # coverage report
```
