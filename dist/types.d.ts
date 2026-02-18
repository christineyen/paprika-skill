/** Recipe from .paprikarecipes export (gzip JSON inside ZIP) */
export interface Recipe {
    uid: string;
    name: string;
    ingredients: string;
    directions: string;
    description: string;
    notes: string;
    nutritional_info: string;
    prep_time: string;
    cook_time: string;
    total_time: string;
    servings: string;
    difficulty: string;
    rating: number;
    source: string;
    source_url: string;
    categories: string[];
    on_favorites: boolean;
    created: string;
    hash: string;
    photo: string;
    photo_hash: string;
    image_url: string;
    in_trash: boolean;
    is_pinned: boolean;
    scale: number | null;
}
/** Compact recipe summary for listing/filtering */
export interface RecipeSummary {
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
}
/** Export freshness metadata */
export interface ExportMeta {
    lastExportLoaded: string;
    exportPath: string;
    recipeCount: number;
}
