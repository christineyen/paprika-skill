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

/** Meal plan entry from the API */
export interface Meal {
  uid: string;
  recipe_uid: string;
  date: string;
  type: number;
  name: string;
  order_flag: number;
  deleted: boolean;
}

/** Grocery item from the API */
export interface GroceryItem {
  uid: string;
  name: string;
  order_flag: number;
  purchased: boolean;
  aisle: string;
  recipe_uid: string;
  ingredient: string;
  recipe: string;
  list_uid: string;
  deleted: boolean;
}

/** Payload for creating a meal plan entry */
export interface MealCreatePayload {
  uid: string;
  recipe_uid: string;
  date: string;
  type: number;
  name: string;
  order_flag: number;
  deleted: boolean;
}

/** Payload for creating a grocery item */
export interface GroceryCreatePayload {
  uid: string;
  name: string;
  order_flag: number;
  purchased: boolean;
  aisle: string;
  recipe_uid: string;
  ingredient: string;
  recipe: string;
  list_uid: string;
  deleted: boolean;
}

/** API response wrapper */
export interface ApiResponse<T> {
  result: T;
}

/** Export freshness metadata */
export interface ExportMeta {
  lastExportLoaded: string;
  exportPath: string;
  recipeCount: number;
}

export enum MealType {
  Unspecified = 0,
  Breakfast = 1,
  Lunch = 2,
  Dinner = 3,
  Snack = 4,
}

/** Allowed fields in user-provided meal input */
export const MEAL_INPUT_FIELDS = ['recipe_uid', 'name', 'date', 'type'] as const;

/** Allowed fields in user-provided grocery input */
export const GROCERY_INPUT_FIELDS = ['name', 'ingredient', 'recipe_uid', 'recipe', 'aisle'] as const;
