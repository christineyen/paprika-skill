---
name: paprika
description: "Browse and filter your Paprika recipe collection. Use when the user asks about their recipes, meal planning, cooking ideas, or anything related to their Paprika Recipe Manager library."
metadata: {"nanobot":{"emoji":"\ud83c\udf36\ufe0f","requires":{"bins":["npx"],"env":["PAPRIKA_EXPORT_PATH"]}}}
---

# Paprika Recipe Browser

Browse, search, and filter recipes from a [Paprika Recipe Manager](https://www.paprikaapp.com/) export file. All operations are offline and read-only.

## Prerequisites

The user must have a `.paprikarecipes` export file. If `PAPRIKA_EXPORT_PATH` is not set, ask for the path.

To export: **Paprika 3 > File > Export > All Recipes** and save the `.paprikarecipes` file.

## CLI Tools

All tools output JSON to stdout and errors to stderr. Run from the skill directory:

```bash
npx tsx src/cli/<tool>.ts [flags]
```

### check-freshness.ts

Check when the recipe export was last loaded.

```bash
npx tsx src/cli/check-freshness.ts
```

Output: `{ isStale, daysSinceUpdate, lastExportLoaded, exportPath, recipeCount }`

- `isStale: true` when >7 days since last load
- `daysSinceUpdate: -1` means no export has ever been loaded

Always run this first. If stale, tell the user their recipe data is old and suggest re-exporting.

### load-recipes.ts

Load and filter recipes from the export file.

```bash
# All recipes as compact summaries
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes

# Highly-rated dinner recipes
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --min-rating 4 --categories Dinner --sort rating

# Search for chicken, full details
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes \
  --search chicken --format full --limit 5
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
| `--format <type>` | string | `summary` | `summary` (compact) or `full` (all fields) |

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

**Full output** adds: ingredients (newline-separated text), directions, notes, source_url, nutritional_info, description, photo/image_url, hash, and other fields.

## Workflow

1. Run `check-freshness.ts` — if stale or missing, ask user for export path
2. Run `load-recipes.ts` with `--format summary` to browse (keeps context small)
3. Use filters (`--categories`, `--min-rating`, `--search`, `--favorites-only`) to narrow
4. Use `--format full --limit N` to get details for specific recipes

## Data Notes

- **Ratings**: 0-5 integers
- **Cook/prep times**: free text (e.g. "15 min", "1 hr 30 min"). Parse carefully
- **Categories**: string arrays (e.g. `["Dinner", "Quick Meals"]`)
- **Ingredients**: newline-separated text. Count lines for ingredient_count
- Recipes with `in_trash: true` are already filtered out
