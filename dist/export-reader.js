import { execSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
/**
 * Parses a .paprikarecipes export file (ZIP of gzip-compressed JSON files).
 * Returns all non-trashed recipes.
 */
export function loadRecipesFromExport(exportPath) {
    // Create temp directory for extraction
    const tmpDir = mkdtempSync(join(tmpdir(), 'paprika-export-'));
    try {
        // Extract the ZIP archive
        // Use ditto on macOS for better Unicode filename handling
        // Falls back to unzip on other platforms
        const isMac = process.platform === 'darwin';
        const unzipCmd = isMac
            ? `ditto -xk "${exportPath}" "${tmpDir}"`
            : `unzip -o -q "${exportPath}" -d "${tmpDir}"`;
        execSync(unzipCmd, { stdio: 'pipe' });
        // Read each .paprikarecipe file
        const files = readdirSync(tmpDir).filter((f) => f.endsWith('.paprikarecipe'));
        const recipes = [];
        for (const file of files) {
            const filePath = join(tmpDir, file);
            const compressed = readFileSync(filePath);
            let json;
            try {
                json = gunzipSync(compressed).toString('utf-8');
            }
            catch {
                // Some .paprikarecipe files may not be gzipped (plain JSON)
                json = compressed.toString('utf-8');
            }
            const recipe = JSON.parse(json);
            // Skip trashed recipes
            if (recipe.in_trash) {
                continue;
            }
            recipes.push(recipe);
        }
        return recipes;
    }
    finally {
        // Clean up temp directory
        rmSync(tmpDir, { recursive: true, force: true });
    }
}
/**
 * Creates a compact summary from a full recipe.
 */
export function summarizeRecipe(recipe) {
    const ingredientLines = recipe.ingredients
        .split('\n')
        .filter(line => line.trim() !== '');
    return {
        uid: recipe.uid,
        name: recipe.name,
        rating: recipe.rating,
        categories: recipe.categories,
        cook_time: recipe.cook_time,
        prep_time: recipe.prep_time,
        total_time: recipe.total_time,
        servings: recipe.servings,
        on_favorites: recipe.on_favorites,
        created: recipe.created,
        ingredient_count: ingredientLines.length,
    };
}
//# sourceMappingURL=export-reader.js.map