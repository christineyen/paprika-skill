#!/usr/bin/env npx tsx
import { checkFreshness } from '../staleness.js';
function main() {
    const result = checkFreshness();
    console.log(JSON.stringify({
        isStale: result.isStale,
        daysSinceUpdate: result.daysSinceUpdate,
        lastExportLoaded: result.meta?.lastExportLoaded ?? null,
        exportPath: result.meta?.exportPath ?? null,
        recipeCount: result.meta?.recipeCount ?? null,
    }, null, 2));
}
main();
//# sourceMappingURL=check-freshness.js.map