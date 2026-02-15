---
name: paprika
description: >
  Access Paprika recipe collection for meal planning and grocery list management.
  Use when the user asks about their recipes, meal planning, cooking, grocery lists,
  or anything related to their Paprika recipe collection.
---

# Paprika Recipe Manager Skill

This skill provides access to the user's Paprika recipe collection and the ability to add entries to their meal planner and grocery list.

## Architecture

- **Recipes** are read from a local `.paprikarecipes` export file (offline, fast)
- **Meal plan and grocery list** are read/written via the Paprika API (v1, HTTP Basic Auth)
- The API is reverse-engineered and unofficial — treat errors gracefully

## Prerequisites

Before using any CLI tool, verify:

1. **Export file**: The user must provide a `.paprikarecipes` export file path. Check if `PAPRIKA_EXPORT_PATH` is set, or ask for the path.
2. **API credentials**: `PAPRIKA_EMAIL` and `PAPRIKA_PASSWORD` environment variables must be set for meal plan and grocery list operations. If not set, tell the user:
   > Set your Paprika credentials: `export PAPRIKA_EMAIL="you@email.com" PAPRIKA_PASSWORD="yourpass"`
3. **Project path**: CLI tools run from the project directory. Use the full path: `npx tsx /Users/cyen/projects/paprika-skill/src/cli/<tool>.ts`

## Export Freshness

Always run `check-freshness.ts` first. If the export is stale (>7 days) or no meta file exists, tell the user:

> Your recipe data is [X days] old. For the best recommendations, export a fresh backup from Paprika:
> **Paprika → File → Export → All Recipes** and share the .paprikarecipes file path.

If no previous export is known, ask the user for the export file path.

## CLI Tools

All tools output JSON to stdout and errors to stderr. Run them with `npx tsx <path> [flags]`.

See [CLI Reference](reference/cli-reference.md) for full documentation.

| Tool | Purpose | Requires API? |
|------|---------|---------------|
| `load-recipes.ts` | Load and filter recipes from export file | No |
| `fetch-meals.ts` | Get current meal plan entries | Yes |
| `fetch-groceries.ts` | Get current grocery list | Yes |
| `add-meals.ts` | Add recipes to meal planner | Yes |
| `add-groceries.ts` | Add ingredients to grocery list | Yes |
| `check-freshness.ts` | Check export file staleness | No |

## Safety Rules

**These rules are absolute and must never be violated:**

1. **NEVER modify, update, or delete any recipe data.** There are no CLI tools for this and no API methods for it. Recipes are read-only.
2. **ONLY write to the meal planner and grocery list.** These are the only two write operations available.
3. **ALWAYS confirm with the user before any write operation.** Show exactly what will be added and get explicit approval.
4. **NEVER log, display, or include credentials in output.** If a credential error occurs, say "check your PAPRIKA_EMAIL and PAPRIKA_PASSWORD" without revealing values.
5. **If a CLI command fails**, show the error message to the user and ask how to proceed. Do not retry automatically.

## Workflow Pattern

The typical flow for meal planning:

1. Check freshness → load recipes (summary format)
2. Understand the user's criteria
3. Filter and rank recipes based on criteria
4. Present top candidates with rationale
5. Get user approval on selections
6. Add approved recipes to meal planner (with date assignments)
7. Optionally add ingredients to grocery list

## Recipe Data Notes

- **Ingredients** are newline-separated text. Count lines for `ingredient_count`.
- **Ratings** are 0-5 integers.
- **Cook/prep times** are free text (e.g., "15 min", "1 hr 30 min", "3 hours"). Parse carefully.
- **Categories** are string arrays (already resolved from UIDs in the export).
- **Dates** in meal entries use `YYYY-MM-DD` format.
- **Meal type** defaults to 3 (Dinner). Values: 0=Unspecified, 1=Breakfast, 2=Lunch, 3=Dinner, 4=Snack.
