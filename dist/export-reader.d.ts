import type { Recipe } from './types.js';
/**
 * Parses a .paprikarecipes export file (ZIP of gzip-compressed JSON files).
 * Returns all non-trashed recipes.
 */
export declare function loadRecipesFromExport(exportPath: string): Recipe[];
/**
 * Creates a compact summary from a full recipe.
 */
export declare function summarizeRecipe(recipe: Recipe): {
    uid: string;
    name: string;
    rating: number;
    categories: string[];
    cook_time: string;
    prep_time: string;
    total_time: string;
    servings: string;
    on_favorites: boolean;
    created: string;
    ingredient_count: number;
};
