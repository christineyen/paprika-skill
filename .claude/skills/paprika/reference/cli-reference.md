# Paprika CLI Reference

All CLI tools are in `/Users/cyen/projects/paprika-skill/src/cli/`. Run with:
```
npx tsx /Users/cyen/projects/paprika-skill/src/cli/<tool>.ts [flags]
```

## load-recipes.ts

Load and filter recipes from a `.paprikarecipes` export file. No API call needed.

**Flags:**
| Flag | Type | Description |
|------|------|-------------|
| `--export <path>` | string | Path to .paprikarecipes file. Falls back to `$PAPRIKA_EXPORT_PATH`. |
| `--min-rating <n>` | number | Minimum rating filter (0-5) |
| `--categories <names>` | string | Comma-separated category names to filter by |
| `--favorites-only` | boolean | Only return favorited recipes |
| `--search <text>` | string | Search name, ingredients, notes, description |
| `--limit <n>` | number | Maximum number of recipes to return |
| `--sort <field>` | string | Sort by: `name` (default), `rating`, `created`, `cook_time` |
| `--format <type>` | string | `summary` (default) or `full` |

**Summary output** (default — use this to keep context compact):
```json
[{
  "uid": "...",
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
}]
```

**Full output** includes all recipe fields (ingredients text, directions, notes, etc.).

**Examples:**
```bash
# Get all recipes as summaries
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes

# Get highly-rated dinner recipes
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes --min-rating 4 --categories Dinner

# Search for chicken recipes, sorted by rating
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes --search chicken --sort rating

# Get full details for specific recipes
npx tsx src/cli/load-recipes.ts --export ~/recipes.paprikarecipes --search "Stir Fry" --format full
```

---

## fetch-meals.ts

Fetch current meal plan entries from the Paprika API. Requires `PAPRIKA_EMAIL` and `PAPRIKA_PASSWORD`.

**Flags:**
| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--start-date` | YYYY-MM-DD | 90 days ago | Start of date range |
| `--end-date` | YYYY-MM-DD | 14 days from now | End of date range |

**Output:**
```json
[{
  "uid": "...",
  "recipe_uid": "...",
  "date": "2024-01-15 00:00:00",
  "type": 3,
  "name": "Quick Chicken Stir Fry",
  "order_flag": 1705276800000,
  "deleted": false
}]
```

Sorted by date. Deleted entries are excluded.

---

## fetch-groceries.ts

Fetch current grocery list from the Paprika API.

**Flags:**
| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--include-purchased` | boolean | false | Include already-purchased items |

**Output:**
```json
[{
  "uid": "...",
  "name": "2 chicken breasts",
  "purchased": false,
  "aisle": "Meat",
  "recipe_uid": "...",
  "ingredient": "2 chicken breasts, sliced",
  "recipe": "Quick Chicken Stir Fry"
}]
```

Sorted by aisle, then order. Deleted items excluded.

---

## add-meals.ts

Add recipes to the Paprika meal planner. Requires API credentials.

**Flags:**
| Flag | Type | Description |
|------|------|-------------|
| `--meals <JSON>` | string | JSON array of meal objects |

**Input format:**
```json
[{
  "recipe_uid": "A1B2C3D4-...",
  "name": "Quick Chicken Stir Fry",
  "date": "2024-01-20",
  "type": 3
}]
```

- `recipe_uid`: UID from the recipe export
- `name`: Recipe name (for display)
- `date`: YYYY-MM-DD format
- `type`: Optional, defaults to 3 (Dinner). Values: 0=Unspecified, 1=Breakfast, 2=Lunch, 3=Dinner, 4=Snack

The tool auto-generates `uid`, `order_flag`, and sets `deleted: false`. **Only the fields listed above are accepted** — unexpected fields cause an error.

**Output:**
```json
{
  "added": 3,
  "meals": [/* created payloads */]
}
```

---

## add-groceries.ts

Add items to the Paprika grocery list. Two modes:

### Mode 1: Extract from recipes
```bash
npx tsx src/cli/add-groceries.ts \
  --from-export ~/recipes.paprikarecipes \
  --recipe-uids "UID1,UID2,UID3"
```

Reads the specified recipes from the export file and adds each ingredient line as a grocery item. Uses the raw ingredient text as-is.

### Mode 2: Explicit items
```bash
npx tsx src/cli/add-groceries.ts --items '[{"name": "Chicken breast", "ingredient": "2 lbs chicken breast"}]'
```

**Input fields:**
| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Display name on grocery list |
| `ingredient` | No | Full ingredient text (defaults to name) |
| `recipe_uid` | No | Source recipe UID |
| `recipe` | No | Source recipe name |
| `aisle` | No | Grocery store aisle |

Auto-generates `uid`, `order_flag`, `purchased: false`, `deleted: false`.

**Output:**
```json
{
  "added": 8,
  "items": [/* created payloads */]
}
```

---

## check-freshness.ts

Check when the recipe export was last loaded and whether it's stale.

**No flags.**

**Output:**
```json
{
  "isStale": true,
  "daysSinceUpdate": 12,
  "lastExportLoaded": "2024-01-03T10:30:00.000Z",
  "exportPath": "/Users/cyen/recipes.paprikarecipes",
  "recipeCount": 187
}
```

- `isStale`: true if >7 days since last load
- `daysSinceUpdate`: -1 if no previous export loaded
- Fields are null if no meta file exists
