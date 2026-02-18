import type { ExportMeta } from './types.js';
export declare function checkFreshness(metaPath?: string): {
    isStale: boolean;
    daysSinceUpdate: number;
    meta: ExportMeta | null;
};
export declare function updateMeta(exportPath: string, recipeCount: number, metaPath?: string): void;
