#!/usr/bin/env npx tsx
import { parseArgs } from 'node:util';
import { loadRecipesFromExport, summarizeRecipe } from '../export-reader.js';
import { updateMeta } from '../staleness.js';
function parseMinutes(timeStr) {
    if (!timeStr)
        return null;
    // Handle formats like "15 min", "1 hr 30 min", "1h30m", "45", "1:30"
    const normalized = timeStr.toLowerCase().trim();
    // Pure number = minutes
    const pureNum = Number(normalized);
    if (!isNaN(pureNum))
        return pureNum;
    let totalMinutes = 0;
    // "X hr Y min" or "X hour Y minute"
    const hrMinMatch = normalized.match(/(\d+)\s*(?:hr|hour)s?\s*(?:(\d+)\s*(?:min|minute)s?)?/);
    if (hrMinMatch) {
        totalMinutes += Number(hrMinMatch[1]) * 60;
        if (hrMinMatch[2])
            totalMinutes += Number(hrMinMatch[2]);
        return totalMinutes;
    }
    // "Xh Ym" or "XhYm"
    const hhmm = normalized.match(/(\d+)h\s*(?:(\d+)m)?/);
    if (hhmm) {
        totalMinutes += Number(hhmm[1]) * 60;
        if (hhmm[2])
            totalMinutes += Number(hhmm[2]);
        return totalMinutes;
    }
    // "X:YY" format
    const colonMatch = normalized.match(/^(\d+):(\d{2})$/);
    if (colonMatch) {
        totalMinutes += Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
        return totalMinutes;
    }
    // "X min" or "X minutes"
    const minMatch = normalized.match(/(\d+)\s*(?:min|minute)s?/);
    if (minMatch)
        return Number(minMatch[1]);
    return null;
}
function main() {
    const { values } = parseArgs({
        options: {
            export: { type: 'string' },
            'min-rating': { type: 'string' },
            categories: { type: 'string' },
            'favorites-only': { type: 'boolean', default: false },
            search: { type: 'string' },
            limit: { type: 'string' },
            sort: { type: 'string' },
            format: { type: 'string', default: 'summary' },
        },
        strict: true,
    });
    const exportPath = values.export ?? process.env['PAPRIKA_EXPORT_PATH'];
    if (!exportPath) {
        console.error(JSON.stringify({
            error: true,
            code: 'MISSING_EXPORT',
            message: 'No export path provided. Use --export <path> or set PAPRIKA_EXPORT_PATH.',
        }));
        process.exit(1);
    }
    let allRecipes;
    try {
        allRecipes = loadRecipesFromExport(exportPath);
    }
    catch (err) {
        console.error(JSON.stringify({
            error: true,
            code: 'EXPORT_READ_FAILED',
            message: `Failed to read export file: ${err instanceof Error ? err.message : String(err)}`,
        }));
        process.exit(1);
        return; // unreachable, but satisfies TypeScript
    }
    // Update staleness metadata
    updateMeta(exportPath, allRecipes.length);
    // Apply filters
    let recipes = allRecipes;
    if (values['min-rating']) {
        const minRating = Number(values['min-rating']);
        recipes = recipes.filter(r => r.rating >= minRating);
    }
    if (values.categories) {
        const cats = values.categories.split(',').map((c) => c.trim().toLowerCase());
        recipes = recipes.filter(r => r.categories.some(rc => cats.includes(rc.toLowerCase())));
    }
    if (values['favorites-only']) {
        recipes = recipes.filter(r => r.on_favorites);
    }
    if (values.search) {
        const term = values.search.toLowerCase();
        recipes = recipes.filter(r => r.name.toLowerCase().includes(term) ||
            r.ingredients.toLowerCase().includes(term) ||
            r.notes.toLowerCase().includes(term) ||
            r.description.toLowerCase().includes(term));
    }
    // Sort
    const sortField = values.sort ?? 'name';
    recipes.sort((a, b) => {
        switch (sortField) {
            case 'rating':
                return b.rating - a.rating;
            case 'created':
                return b.created.localeCompare(a.created);
            case 'cook_time': {
                const aMin = parseMinutes(a.cook_time) ?? Infinity;
                const bMin = parseMinutes(b.cook_time) ?? Infinity;
                return aMin - bMin;
            }
            case 'name':
            default:
                return a.name.localeCompare(b.name);
        }
    });
    // Limit
    if (values.limit) {
        recipes = recipes.slice(0, Number(values.limit));
    }
    // Output
    if (values.format === 'full') {
        console.log(JSON.stringify(recipes, null, 2));
    }
    else {
        const summaries = recipes.map(summarizeRecipe);
        console.log(JSON.stringify(summaries, null, 2));
    }
}
main();
//# sourceMappingURL=load-recipes.js.map