/**
 * Script to generate the test-export.paprikarecipes fixture file.
 * Run once with: npx tsx tests/fixtures/create-test-export.ts
 */
import { gzipSync } from 'node:zlib';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const recipes = [
  {
    uid: "A1B2C3D4-E5F6-7890-ABCD-EF1234567890",
    name: "Quick Chicken Stir Fry",
    ingredients: "2 chicken breasts, sliced\n2 tbsp soy sauce\n1 tbsp sesame oil\n2 cups broccoli florets\n1 red bell pepper, sliced\n3 cloves garlic, minced\n1 tbsp ginger, grated\nSalt and pepper to taste",
    directions: "Heat sesame oil in a large skillet.\nAdd chicken and cook until golden.\nAdd garlic and ginger.\nAdd vegetables and stir fry.\nAdd soy sauce and toss.",
    description: "A fast weeknight dinner",
    notes: "Can substitute tofu for chicken",
    nutritional_info: "",
    prep_time: "10 min",
    cook_time: "15 min",
    total_time: "25 min",
    servings: "4",
    difficulty: "",
    rating: 5,
    source: "Family recipe",
    source_url: "",
    categories: ["Dinner", "Quick Meals", "Asian"],
    on_favorites: true,
    created: "2023-06-15 12:00:00",
    hash: "abc123def456",
    photo: "",
    photo_hash: "",
    image_url: "",
    in_trash: false,
    is_pinned: false,
    scale: null,
  },
  {
    uid: "B2C3D4E5-F6A7-8901-BCDE-F12345678901",
    name: "Pasta Carbonara",
    ingredients: "1 lb spaghetti\n4 slices bacon\n3 eggs\n1 cup parmesan cheese, grated\nBlack pepper",
    directions: "Cook pasta. Fry bacon. Mix eggs and cheese. Combine.",
    description: "Classic Italian comfort food",
    notes: "",
    nutritional_info: "",
    prep_time: "5 min",
    cook_time: "20 min",
    total_time: "25 min",
    servings: "4",
    difficulty: "",
    rating: 4,
    source: "",
    source_url: "",
    categories: ["Dinner", "Italian"],
    on_favorites: false,
    created: "2023-03-10 10:00:00",
    hash: "def456ghi789",
    photo: "",
    photo_hash: "",
    image_url: "",
    in_trash: false,
    is_pinned: false,
    scale: null,
  },
  {
    uid: "C3D4E5F6-A7B8-9012-CDEF-123456789012",
    name: "Slow Braised Short Ribs",
    ingredients: "3 lbs beef short ribs\n2 cups red wine\n1 onion, diced\n3 carrots, chopped\n4 cloves garlic\n2 cups beef broth\n2 tbsp tomato paste\nSalt and pepper\nFresh thyme",
    directions: "Sear ribs. Saute vegetables. Deglaze with wine. Add broth. Braise 3 hours.",
    description: "Weekend special occasion dinner",
    notes: "Start early - needs 3+ hours",
    nutritional_info: "",
    prep_time: "30 min",
    cook_time: "3 hours",
    total_time: "3 hr 30 min",
    servings: "6",
    difficulty: "Medium",
    rating: 5,
    source: "Bon Appetit",
    source_url: "https://example.com/short-ribs",
    categories: ["Dinner", "Special Occasion"],
    on_favorites: true,
    created: "2022-11-20 15:30:00",
    hash: "ghi789jkl012",
    photo: "",
    photo_hash: "",
    image_url: "",
    in_trash: false,
    is_pinned: true,
    scale: null,
  },
  {
    uid: "D4E5F6A7-B8C9-0123-DEFA-234567890123",
    name: "Simple Green Salad",
    ingredients: "1 head romaine lettuce\n1 cucumber, sliced\n1 cup cherry tomatoes\n2 tbsp olive oil\n1 tbsp lemon juice\nSalt",
    directions: "Wash and chop lettuce. Add cucumber and tomatoes. Dress with olive oil and lemon.",
    description: "Light and healthy side",
    notes: "",
    nutritional_info: "Low calorie, high fiber",
    prep_time: "10 min",
    cook_time: "",
    total_time: "10 min",
    servings: "2",
    difficulty: "Easy",
    rating: 3,
    source: "",
    source_url: "",
    categories: ["Salad", "Healthy", "Quick Meals"],
    on_favorites: false,
    created: "2024-01-05 09:00:00",
    hash: "jkl012mno345",
    photo: "",
    photo_hash: "",
    image_url: "",
    in_trash: false,
    is_pinned: false,
    scale: null,
  },
  {
    uid: "E5F6A7B8-C9D0-1234-EFAB-345678901234",
    name: "Trashed Recipe",
    ingredients: "This recipe is in the trash",
    directions: "Should not appear",
    description: "",
    notes: "",
    nutritional_info: "",
    prep_time: "",
    cook_time: "",
    total_time: "",
    servings: "",
    difficulty: "",
    rating: 0,
    source: "",
    source_url: "",
    categories: [],
    on_favorites: false,
    created: "2020-01-01 00:00:00",
    hash: "trash123",
    photo: "",
    photo_hash: "",
    image_url: "",
    in_trash: true,
    is_pinned: false,
    scale: null,
  },
];

// Create temp dir, write gzipped recipe files, then zip
const tmpDir = mkdtempSync(join(tmpdir(), 'paprika-fixture-'));

try {
  for (const recipe of recipes) {
    const json = JSON.stringify(recipe);
    const compressed = gzipSync(Buffer.from(json, 'utf-8'));
    const filename = `${recipe.name}.paprikarecipe`;
    writeFileSync(join(tmpDir, filename), compressed);
  }

  const outputPath = join(__dirname, 'test-export.paprikarecipes');
  // Create ZIP from the temp directory
  execSync(`cd "${tmpDir}" && zip -q "${outputPath}" *.paprikarecipe`);
  console.log(`Created ${outputPath} with ${recipes.length} recipes`);
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
