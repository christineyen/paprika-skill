---
name: meal-plan
description: Plan meals from your Paprika recipes and add to your meal planner + grocery list
args:
  - name: criteria
    description: What kind of meals you want (e.g. "3-4 quick healthy dinners we haven't made in a while")
    required: false
---

**Use the paprika skill** for data model details and CLI reference.

## Workflow

Follow these steps in order. At each step, show progress to the user.

### Step 1: Check Export Freshness

Run `check-freshness.ts`. Based on the result:

- **No meta file** (daysSinceUpdate = -1): Ask the user for the path to their `.paprikarecipes` export file.
- **Stale** (>7 days): Tell the user their recipe data is X days old and suggest exporting a fresh backup from Paprika, but offer to proceed with the existing data if they prefer.
- **Fresh**: Note the export path from the meta file and proceed.

### Step 2: Understand the Request

Parse `$ARGUMENTS` (or ask the user if no arguments given) to extract:

- **Count**: How many meals? Default: 4
- **Meal type**: Dinner (default), lunch, etc.
- **Time constraints**: "quick" = cook_time under 30 min; "weeknight" = total_time under 45 min
- **Dietary/category preferences**: "healthy", "vegetarian", "Asian", etc. — match against recipe categories
- **Rating preference**: "favorites" = on_favorites; "best" = rating >= 4
- **Recency**: "haven't made in a while" = deprioritize recipes in recent meal history
- **Date range**: Which days to plan for? Default: next 7 days, picking appropriate weekdays

### Step 3: Load Data

Run these commands:

1. `load-recipes.ts --export <path> --format summary` — get all recipes
2. `fetch-meals.ts --start-date <90 days ago>` — get recent meal history (for recency-based ranking)

### Step 4: Filter & Rank

Apply the user's criteria to the recipe summaries:

1. **Category filter**: If user mentioned categories, filter by them
2. **Rating filter**: Apply minimum rating if specified
3. **Time filter**: Parse cook_time/total_time strings and filter if time constraints given
4. **Favorites filter**: If requested
5. **Recency ranking**: Cross-reference with meal history. Recipes that appear in recent meals get deprioritized. Recipes never seen in the meal history are boosted.
6. **Sort** by best match to criteria, then by rating as tiebreaker

Select the top candidates — roughly 2x the requested count to give the user choices.

### Step 5: Present Candidates

For the top candidates, load full details: `load-recipes.ts --export <path> --search "<name>" --format full --limit 1`

Present each candidate in a clear format:

```
1. **Recipe Name** ★★★★★
   Cook time: 15 min | Servings: 4 | Categories: Dinner, Quick Meals
   Ingredients: 8 items
   Last planned: Jan 15 (or "Never planned")
   Why: Matches "quick dinner", highly rated, not cooked recently
```

Ask the user to pick: "Which recipes would you like? (e.g., '1, 3, 5' or 'all')"

### Step 6: Assign Dates

Once the user selects recipes, propose dates:

- Spread selected recipes across the requested date range
- Default to upcoming weekdays (Mon-Fri) for "weeknight" requests
- Skip days that already have meal plan entries

Present the proposed schedule:
```
Mon Jan 20: Quick Chicken Stir Fry
Wed Jan 22: Pasta Carbonara
Fri Jan 24: Simple Green Salad
```

Ask the user to confirm or adjust.

### Step 7: Add to Meal Planner

Run `add-meals.ts` with the confirmed selections:

```bash
npx tsx src/cli/add-meals.ts --meals '[
  {"recipe_uid": "...", "name": "Quick Chicken Stir Fry", "date": "2024-01-20", "type": 3},
  {"recipe_uid": "...", "name": "Pasta Carbonara", "date": "2024-01-22", "type": 3}
]'
```

Report success: "Added X meals to your Paprika meal planner."

### Step 8: Grocery List

Ask: **"Would you like me to add the ingredients to your grocery list?"**

If yes:

1. Run `fetch-groceries.ts` to check what's already on the list
2. Run `add-groceries.ts --from-export <path> --recipe-uids "<uid1>,<uid2>,..."` to add ingredients
3. Report what was added: "Added X ingredients to your grocery list for Y recipes."

If no: Done! Wish them happy cooking.
