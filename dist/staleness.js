import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const DEFAULT_STALE_DAYS = 7;
function getDefaultMetaPath() {
    // Resolve to the project root (parent of src/)
    const thisDir = dirname(fileURLToPath(import.meta.url));
    const projectRoot = join(thisDir, '..');
    return join(projectRoot, '.paprika-meta.json');
}
export function checkFreshness(metaPath) {
    const path = metaPath ?? getDefaultMetaPath();
    if (!existsSync(path)) {
        return { isStale: true, daysSinceUpdate: -1, meta: null };
    }
    const raw = readFileSync(path, 'utf-8');
    const meta = JSON.parse(raw);
    const lastLoaded = new Date(meta.lastExportLoaded);
    const now = new Date();
    const daysSinceUpdate = Math.floor((now.getTime() - lastLoaded.getTime()) / (1000 * 60 * 60 * 24));
    return {
        isStale: daysSinceUpdate >= DEFAULT_STALE_DAYS,
        daysSinceUpdate,
        meta,
    };
}
export function updateMeta(exportPath, recipeCount, metaPath) {
    const path = metaPath ?? getDefaultMetaPath();
    const meta = {
        lastExportLoaded: new Date().toISOString(),
        exportPath,
        recipeCount,
    };
    writeFileSync(path, JSON.stringify(meta, null, 2) + '\n');
}
//# sourceMappingURL=staleness.js.map