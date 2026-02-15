import { describe, it, expect } from 'vitest';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRecipesFromExport, summarizeRecipe } from '../../src/export-reader.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = join(__dirname, '..', 'fixtures');
const testExportPath = join(fixturesDir, 'test-export.paprikarecipes');

describe('export-reader', () => {
  describe('loadRecipesFromExport', () => {
    it('loads all non-trashed recipes from a .paprikarecipes file', () => {
      const recipes = loadRecipesFromExport(testExportPath);

      // The fixture has 5 recipes, 1 is trashed
      expect(recipes).toHaveLength(4);
    });

    it('excludes trashed recipes', () => {
      const recipes = loadRecipesFromExport(testExportPath);
      const names = recipes.map(r => r.name);

      expect(names).not.toContain('Trashed Recipe');
    });

    it('parses recipe fields correctly', () => {
      const recipes = loadRecipesFromExport(testExportPath);
      const stirFry = recipes.find(r => r.name === 'Quick Chicken Stir Fry');

      expect(stirFry).toBeDefined();
      expect(stirFry!.uid).toBe('A1B2C3D4-E5F6-7890-ABCD-EF1234567890');
      expect(stirFry!.rating).toBe(5);
      expect(stirFry!.cook_time).toBe('15 min');
      expect(stirFry!.categories).toEqual(['Dinner', 'Quick Meals', 'Asian']);
      expect(stirFry!.on_favorites).toBe(true);
      expect(stirFry!.ingredients).toContain('chicken breasts');
    });

    it('parses all recipe types with varying metadata', () => {
      const recipes = loadRecipesFromExport(testExportPath);

      const carbonara = recipes.find(r => r.name === 'Pasta Carbonara');
      expect(carbonara).toBeDefined();
      expect(carbonara!.rating).toBe(4);
      expect(carbonara!.on_favorites).toBe(false);

      const ribs = recipes.find(r => r.name === 'Slow Braised Short Ribs');
      expect(ribs).toBeDefined();
      expect(ribs!.rating).toBe(5);
      expect(ribs!.is_pinned).toBe(true);
      expect(ribs!.cook_time).toBe('3 hours');

      const salad = recipes.find(r => r.name === 'Simple Green Salad');
      expect(salad).toBeDefined();
      expect(salad!.rating).toBe(3);
      expect(salad!.cook_time).toBe('');
    });

    it('throws for non-existent file', () => {
      expect(() => loadRecipesFromExport('/nonexistent/path.paprikarecipes')).toThrow();
    });
  });

  describe('summarizeRecipe', () => {
    it('creates a compact summary with ingredient count', () => {
      const recipes = loadRecipesFromExport(testExportPath);
      const stirFry = recipes.find(r => r.name === 'Quick Chicken Stir Fry')!;
      const summary = summarizeRecipe(stirFry);

      expect(summary.uid).toBe(stirFry.uid);
      expect(summary.name).toBe('Quick Chicken Stir Fry');
      expect(summary.rating).toBe(5);
      expect(summary.categories).toEqual(['Dinner', 'Quick Meals', 'Asian']);
      expect(summary.cook_time).toBe('15 min');
      expect(summary.ingredient_count).toBe(8);
    });

    it('handles recipe with empty ingredients', () => {
      const recipe = {
        uid: 'test',
        name: 'Empty',
        ingredients: '',
        directions: '',
        description: '',
        notes: '',
        nutritional_info: '',
        prep_time: '',
        cook_time: '',
        total_time: '',
        servings: '',
        difficulty: '',
        rating: 0,
        source: '',
        source_url: '',
        categories: [] as string[],
        on_favorites: false,
        created: '',
        hash: '',
        photo: '',
        photo_hash: '',
        image_url: '',
        in_trash: false,
        is_pinned: false,
        scale: null,
      };
      const summary = summarizeRecipe(recipe);
      expect(summary.ingredient_count).toBe(0);
    });
  });
});
