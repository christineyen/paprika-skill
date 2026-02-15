import { describe, it, expect, beforeAll } from 'vitest';
import { z } from 'zod';
import { PaprikaClient } from '../../src/client.js';

/**
 * Integration tests against the real Paprika API.
 *
 * These tests are DISABLED by default. To run them:
 *   PAPRIKA_INTEGRATION_TEST=1 PAPRIKA_EMAIL=you@email.com PAPRIKA_PASSWORD=yourpass \
 *     npx vitest run -c vitest.config.integration.ts
 *
 * Write tests require an additional flag:
 *   PAPRIKA_INTEGRATION_WRITE_TEST=1
 */

const INTEGRATION_ENABLED = process.env['PAPRIKA_INTEGRATION_TEST'] === '1';
const WRITE_TESTS_ENABLED = process.env['PAPRIKA_INTEGRATION_WRITE_TEST'] === '1';

// Zod schemas for validating API response shapes
const MealSchema = z.object({
  uid: z.string(),
  recipe_uid: z.string(),
  date: z.string(),
  type: z.number(),
  name: z.string(),
  order_flag: z.number(),
  deleted: z.boolean(),
});

const GroceryItemSchema = z.object({
  uid: z.string(),
  name: z.string(),
  order_flag: z.number(),
  purchased: z.boolean(),
  aisle: z.string(),
  recipe_uid: z.string(),
  ingredient: z.string(),
  recipe: z.string(),
  list_uid: z.string(),
  deleted: z.boolean(),
});

describe.skipIf(!INTEGRATION_ENABLED)('Paprika API Integration', () => {
  let client: PaprikaClient;

  beforeAll(() => {
    client = new PaprikaClient();
  });

  describe('authentication', () => {
    it('can authenticate and make API calls', async () => {
      // If this doesn't throw, auth works
      const meals = await client.getMeals();
      expect(Array.isArray(meals)).toBe(true);
    });
  });

  describe('getMeals', () => {
    it('returns an array', async () => {
      const meals = await client.getMeals();
      expect(Array.isArray(meals)).toBe(true);
    });

    it('returns meals matching the expected schema', async () => {
      const meals = await client.getMeals();

      if (meals.length > 0) {
        // Validate first meal against schema
        const result = MealSchema.safeParse(meals[0]);
        expect(result.success).toBe(true);
        if (!result.success) {
          console.error('Schema validation errors:', result.error.issues);
        }
      }
    });

    it('all meals match the expected schema', async () => {
      const meals = await client.getMeals();

      for (const meal of meals) {
        const result = MealSchema.safeParse(meal);
        if (!result.success) {
          console.error(`Meal ${meal.uid} failed validation:`, result.error.issues);
        }
        expect(result.success).toBe(true);
      }
    });
  });

  describe('getGroceries', () => {
    it('returns an array', async () => {
      const items = await client.getGroceries();
      expect(Array.isArray(items)).toBe(true);
    });

    it('returns items matching the expected schema', async () => {
      const items = await client.getGroceries();

      if (items.length > 0) {
        const result = GroceryItemSchema.safeParse(items[0]);
        expect(result.success).toBe(true);
        if (!result.success) {
          console.error('Schema validation errors:', result.error.issues);
        }
      }
    });

    it('all grocery items match the expected schema', async () => {
      const items = await client.getGroceries();

      for (const item of items) {
        const result = GroceryItemSchema.safeParse(item);
        if (!result.success) {
          console.error(`Grocery ${item.uid} failed validation:`, result.error.issues);
        }
        expect(result.success).toBe(true);
      }
    });
  });

  describe.skipIf(!WRITE_TESTS_ENABLED)('write operations', () => {
    it('can add a meal to the planner', async () => {
      const { randomUUID } = await import('node:crypto');
      const uid = randomUUID().toUpperCase();
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split('T')[0]!;

      await client.addMeals([{
        uid,
        recipe_uid: '',
        date: `${dateStr} 00:00:00`,
        type: 3,
        name: '[TEST] Integration Test Meal - Delete Me',
        order_flag: Date.now(),
        deleted: false,
      }]);

      // Verify it appears in meals
      const meals = await client.getMeals();
      const found = meals.find(m => m.uid === uid);
      expect(found).toBeDefined();
      expect(found!.name).toContain('[TEST]');
    });

    it('can add a grocery item', async () => {
      const { randomUUID } = await import('node:crypto');
      const uid = randomUUID().toUpperCase();

      await client.addGroceries([{
        uid,
        name: '[TEST] Integration Test Item - Delete Me',
        order_flag: Date.now(),
        purchased: false,
        aisle: '',
        recipe_uid: '',
        ingredient: '[TEST] Integration test ingredient',
        recipe: '',
        list_uid: '',
        deleted: false,
      }]);

      // Verify it appears in groceries
      const items = await client.getGroceries();
      const found = items.find(i => i.uid === uid);
      expect(found).toBeDefined();
      expect(found!.name).toContain('[TEST]');
    });
  });
});
