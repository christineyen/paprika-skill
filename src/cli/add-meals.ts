#!/usr/bin/env npx tsx
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import { PaprikaClient } from '../client.js';
import { MEAL_INPUT_FIELDS, MealType } from '../types.js';
import type { MealCreatePayload } from '../types.js';

interface MealInput {
  recipe_uid: string;
  name: string;
  date: string;
  type?: number;
}

function validateMealInput(input: unknown): MealInput[] {
  if (!Array.isArray(input)) {
    throw new Error('Input must be a JSON array of meal objects.');
  }

  return input.map((item, index) => {
    if (typeof item !== 'object' || item === null) {
      throw new Error(`Meal at index ${index} must be an object.`);
    }

    // Check for unexpected fields
    const allowedSet = new Set<string>(MEAL_INPUT_FIELDS);
    for (const key of Object.keys(item as Record<string, unknown>)) {
      if (!allowedSet.has(key)) {
        throw new Error(
          `Meal at index ${index} has unexpected field "${key}". ` +
          `Only allowed fields: ${MEAL_INPUT_FIELDS.join(', ')}`
        );
      }
    }

    const obj = item as Record<string, unknown>;

    if (typeof obj['recipe_uid'] !== 'string' || !obj['recipe_uid']) {
      throw new Error(`Meal at index ${index} requires a "recipe_uid" string.`);
    }
    if (typeof obj['name'] !== 'string' || !obj['name']) {
      throw new Error(`Meal at index ${index} requires a "name" string.`);
    }
    if (typeof obj['date'] !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(obj['date'])) {
      throw new Error(`Meal at index ${index} requires a "date" in YYYY-MM-DD format.`);
    }

    const type = obj['type'] !== undefined ? Number(obj['type']) : MealType.Dinner;
    if (type < 0 || type > 4) {
      throw new Error(`Meal at index ${index} has invalid "type" (must be 0-4).`);
    }

    return {
      recipe_uid: obj['recipe_uid'] as string,
      name: obj['name'] as string,
      date: obj['date'] as string,
      type,
    };
  });
}

function main() {
  const { values } = parseArgs({
    options: {
      meals: { type: 'string' },
    },
    strict: true,
  });

  if (!values.meals) {
    console.error(JSON.stringify({
      error: true,
      code: 'MISSING_INPUT',
      message: 'Provide --meals with a JSON array of meal objects.',
    }));
    process.exit(1);
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(values.meals);
  } catch {
    console.error(JSON.stringify({
      error: true,
      code: 'INVALID_JSON',
      message: 'Failed to parse --meals as JSON.',
    }));
    process.exit(1);
    return;
  }

  let inputs: MealInput[];
  try {
    inputs = validateMealInput(parsed);
  } catch (err) {
    console.error(JSON.stringify({
      error: true,
      code: 'VALIDATION_ERROR',
      message: err instanceof Error ? err.message : String(err),
    }));
    process.exit(1);
    return;
  }

  const payloads: MealCreatePayload[] = inputs.map((input, index) => ({
    uid: randomUUID().toUpperCase(),
    recipe_uid: input.recipe_uid,
    date: `${input.date} 00:00:00`,
    type: input.type ?? MealType.Dinner,
    name: input.name,
    order_flag: Date.now() + index,
    deleted: false,
  }));

  const client = new PaprikaClient();

  client.addMeals(payloads).then(() => {
    console.log(JSON.stringify({
      added: payloads.length,
      meals: payloads,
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
