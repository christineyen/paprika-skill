import { gunzipSync, inflateRawSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import type { Recipe } from './types.js';

/**
 * Minimal ZIP reader — extracts file entries from a ZIP archive.
 * Handles stored (method 0) and deflated (method 8) entries.
 * No external dependencies, no temp files, no shell commands.
 */
function readZipEntries(zipPath: string): Array<{ name: string; data: Buffer }> {
  const buf = readFileSync(zipPath);
  const entries: Array<{ name: string; data: Buffer }> = [];

  // Find End of Central Directory record (last 22+ bytes)
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP: End of Central Directory not found');
  }

  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const cdEntries = buf.readUInt16LE(eocdOffset + 10);

  let pos = cdOffset;
  for (let i = 0; i < cdEntries; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error('Invalid ZIP: bad central directory entry');
    }

    const method = buf.readUInt16LE(pos + 10);
    const compressedSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localHeaderOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf-8');

    // Read local file header to find actual data start
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;

    let data: Buffer;
    if (method === 0) {
      // Stored — raw bytes
      data = buf.subarray(dataStart, dataStart + compressedSize);
    } else if (method === 8) {
      // Deflated — inflate with raw flag
      data = inflateRawSync(buf.subarray(dataStart, dataStart + compressedSize));
    } else {
      // Skip unsupported compression methods
      pos += 46 + nameLen + extraLen + commentLen;
      continue;
    }

    entries.push({ name, data });
    pos += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

/**
 * Parses a .paprikarecipes export file (ZIP of gzip-compressed JSON files).
 * Returns all non-trashed recipes.
 */
export function loadRecipesFromExport(exportPath: string): Recipe[] {
  const entries = readZipEntries(exportPath);
  const recipes: Recipe[] = [];

  for (const entry of entries) {
    if (!entry.name.endsWith('.paprikarecipe')) {
      continue;
    }

    let json: string;
    try {
      json = gunzipSync(entry.data).toString('utf-8');
    } catch {
      // Some .paprikarecipe files may not be gzipped (plain JSON)
      json = entry.data.toString('utf-8');
    }

    const recipe = JSON.parse(json) as Recipe;

    if (recipe.in_trash) {
      continue;
    }

    recipes.push(recipe);
  }

  return recipes;
}

/**
 * Creates a compact summary from a full recipe.
 */
export function summarizeRecipe(recipe: Recipe) {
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
