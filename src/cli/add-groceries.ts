#!/usr/bin/env npx tsx
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import { PaprikaClient } from '../client.js';
import { loadRecipesFromExport } from '../export-reader.js';
import { GROCERY_INPUT_FIELDS } from '../types.js';
import type { GroceryCreatePayload } from '../types.js';

interface GroceryInput {
  name: string;
  ingredient: string;
  recipe_uid?: string;
  recipe?: string;
  aisle?: string;
}

function validateGroceryInput(input: unknown): GroceryInput[] {
  if (!Array.isArray(input)) {
    throw new Error('Input must be a JSON array of grocery item objects.');
  }

  return input.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new Error(`Item at index ${index} must be an object.`);
    }

    // Check for unexpected fields
    const allowedSet = new Set<string>(GROCERY_INPUT_FIELDS);
    for (const key of Object.keys(item as Record<string, unknown>)) {
      if (!allowedSet.has(key)) {
        throw new Error(
          `Item at index ${index} has unexpected field "${key}". ` +
          `Only allowed fields: ${GROCERY_INPUT_FIELDS.join(', ')}`
        );
      }
    }

    const obj = item as Record<string, unknown>;

    if (typeof obj['name'] !== 'string' || !obj['name']) {
      throw new Error(`Item at index ${index} requires a "name" string.`);
    }

    return {
      name: obj['name'] as string,
      ingredient: (obj['ingredient'] as string) ?? obj['name'] as string,
      recipe_uid: (obj['recipe_uid'] as string) ?? '',
      recipe: (obj['recipe'] as string) ?? '',
      aisle: (obj['aisle'] as string) ?? '',
    };
  });
}

function groceryItemsFromRecipes(
  exportPath: string,
  recipeUids: string[],
): GroceryInput[] {
  const recipes = loadRecipesFromExport(exportPath);
  const uidSet = new Set(recipeUids);
  const items: GroceryInput[] = [];

  for (const recipe of recipes) {
    if (!uidSet.has(recipe.uid)) continue;

    const lines = recipe.ingredients
      .split('\n')
      .map(line => line.trim())
      .filter(line => line !== '');

    for (const line of lines) {
      items.push({
        name: line,
        ingredient: line,
        recipe_uid: recipe.uid,
        recipe: recipe.name,
      });
    }
  }

  return items;
}

function main() {
  const { values } = parseArgs({
    options: {
      items: { type: 'string' },
      'from-export': { type: 'string' },
      'recipe-uids': { type: 'string' },
    },
    strict: true,
  });

  let inputs: GroceryInput[];

  if (values['from-export'] && values['recipe-uids']) {
    // Mode: extract ingredients from recipes in the export
    const uids = values['recipe-uids'].split(',').map((u: string) => u.trim());
    try {
      inputs = groceryItemsFromRecipes(values['from-export'], uids);
    } catch (err) {
      console.error(JSON.stringify({
        error: true,
        code: 'EXPORT_READ_FAILED',
        message: err instanceof Error ? err.message : String(err),
      }));
      process.exit(1);
      return;
    }
  } else if (values.items) {
    // Mode: explicit JSON items
    let parsed: unknown;
    try {
      parsed = JSON.parse(values.items);
    } catch {
      console.error(JSON.stringify({
        error: true,
        code: 'INVALID_JSON',
        message: 'Failed to parse --items as JSON.',
      }));
      process.exit(1);
      return;
    }

    try {
      inputs = validateGroceryInput(parsed);
    } catch (err) {
      console.error(JSON.stringify({
        error: true,
        code: 'VALIDATION_ERROR',
        message: err instanceof Error ? err.message : String(err),
      }));
      process.exit(1);
      return;
    }
  } else {
    console.error(JSON.stringify({
      error: true,
      code: 'MISSING_INPUT',
      message: 'Provide --items with JSON array, or --from-export <path> --recipe-uids <uid1,uid2,...>',
    }));
    process.exit(1);
    return;
  }

  const payloads: GroceryCreatePayload[] = inputs.map((input, index) => ({
    uid: randomUUID().toUpperCase(),
    name: input.name,
    order_flag: Date.now() + index,
    purchased: false,
    aisle: input.aisle ?? '',
    recipe_uid: input.recipe_uid ?? '',
    ingredient: input.ingredient,
    recipe: input.recipe ?? '',
    list_uid: '',
    deleted: false,
  }));

  const client = new PaprikaClient();

  client.addGroceries(payloads).then(() => {
    console.log(JSON.stringify({
      added: payloads.length,
      items: payloads,
    }, null, 2));
  }).catch(err => {
    console.error(JSON.stringify({
      error: true,
      code: 'API_ERROR',
      message: err instanceof Error ? err.message : String(err),
    }));
    process.exit(1);
  });
}

main();
