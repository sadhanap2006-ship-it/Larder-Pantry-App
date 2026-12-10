import { RECIPE_DATABASE } from '../data/recipeDatabase';
import { DietaryTag, PantryItem, Recipe, RecipeIngredient, RecipeMatchResult } from '../types';
import { calculateFuzzyScore } from './receiptParser';

/**
 * Calculates days between today and a target ISO date string (YYYY-MM-DD)
 */
export function getDaysUntil(dateString: string, referenceDate: Date = new Date()): number {
  const target = new Date(dateString);
  const now = new Date(referenceDate.toISOString().split('T')[0]);
  const diffTime = target.getTime() - now.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Computes waste risk weight based on how close an ingredient is to expiring
 */
export function calculateExpiryUrgencyWeight(daysLeft: number): number {
  if (daysLeft < 0) return 120; // Expired (needs urgent check or cook today if still good)
  if (daysLeft === 0) return 100; // Expires today!
  if (daysLeft === 1) return 85;  // Expires tomorrow
  if (daysLeft === 2) return 70;  // 2 days left
  if (daysLeft <= 4) return 40;  // 3-4 days left
  if (daysLeft <= 7) return 20;  // within a week
  return 5;                       // stable pantry staple
}

/**
 * Checks if a recipe ingredient is matched by any item currently in the pantry
 */
export function findMatchingPantryItem(
  ingredient: RecipeIngredient,
  pantryItems: PantryItem[]
): PantryItem | null {
  const ingName = ingredient.name.toLowerCase();

  let bestItem: PantryItem | null = null;
  let highestScore = 0;

  for (const item of pantryItems) {
    if (item.quantity <= 0) continue;

    const itemName = item.name.toLowerCase();
    const score = calculateFuzzyScore(ingName, itemName);

    if (score > highestScore) {
      highestScore = score;
      bestItem = item;
    }
  }

  // Accept strong semantic match
  return highestScore >= 0.55 ? bestItem : null;
}

export interface RecipeFilterOptions {
  dietaryTags: DietaryTag[];
  maxCookTimeMinutes?: number;
  onlyPantryAvailable?: boolean; // matchScore >= 75%
  searchQuery?: string;
  referenceDate?: Date;
}

/**
 * AI-powered Expiry-First Recipe Matcher
 * Evaluates recipes against current household pantry stock, prioritizing items facing imminent waste
 */
export function matchAndRankRecipes(
  pantryItems: PantryItem[],
  customRecipes: Recipe[] = [],
  options: RecipeFilterOptions = { dietaryTags: [] }
): RecipeMatchResult[] {
  const allRecipes = [...customRecipes, ...RECIPE_DATABASE];
  const refDate = options.referenceDate || new Date();

  const results: RecipeMatchResult[] = [];

  for (const recipe of allRecipes) {
    // 1. Dietary filter
    if (options.dietaryTags.length > 0) {
      const hasAllTags = options.dietaryTags.every(tag => recipe.dietaryTags.includes(tag));
      if (!hasAllTags) continue;
    }

    // 2. Cook time filter
    if (options.maxCookTimeMinutes && (recipe.cookTimeMinutes + recipe.prepTimeMinutes) > options.maxCookTimeMinutes) {
      continue;
    }

    // 3. Search query
    if (options.searchQuery && options.searchQuery.trim()) {
      const q = options.searchQuery.toLowerCase();
      const matchTitle = recipe.title.toLowerCase().includes(q);
      const matchDesc = recipe.description.toLowerCase().includes(q);
      const matchIng = recipe.ingredients.some(i => i.name.toLowerCase().includes(q));
      if (!matchTitle && !matchDesc && !matchIng) continue;
    }

    // 4. Match ingredients against pantry
    const nonStapleIngredients = recipe.ingredients.filter(i => !i.isPantryStaple);
    const availableIngredients: RecipeMatchResult['availableIngredients'] = [];
    const missingIngredients: RecipeIngredient[] = [];

    let totalUrgencyWeight = 0;

    for (const ingredient of recipe.ingredients) {
      if (ingredient.isPantryStaple) {
        // Pantry staples like salt or black pepper don't penalize recipe match
        continue;
      }

      const matchedPantryItem = findMatchingPantryItem(ingredient, pantryItems);
      if (matchedPantryItem) {
        const daysUntilExpiry = getDaysUntil(matchedPantryItem.expiryDate, refDate);
        const weight = calculateExpiryUrgencyWeight(daysUntilExpiry);
        totalUrgencyWeight += weight;

        availableIngredients.push({
          recipeIngredient: ingredient,
          pantryItem: matchedPantryItem,
          daysUntilExpiry,
        });
      } else {
        missingIngredients.push(ingredient);
      }
    }

    const totalCount = nonStapleIngredients.length;
    const matchCount = availableIngredients.length;
    const matchPercentage = totalCount > 0 ? Math.round((matchCount / totalCount) * 100) : 100;

    if (options.onlyPantryAvailable && matchPercentage < 65) {
      continue;
    }

    // Composite urgency score: combines coverage and the criticality of expiring ingredients
    const expiryUrgencyScore = Math.round(totalUrgencyWeight * (matchPercentage / 100));

    results.push({
      recipe,
      matchScore: matchPercentage,
      expiryUrgencyScore,
      availableIngredients,
      missingIngredients,
    });
  }

  // Sort primarily by expiry urgency score (cook expiring food first!), then by match score
  results.sort((a, b) => {
    if (b.expiryUrgencyScore !== a.expiryUrgencyScore) {
      return b.expiryUrgencyScore - a.expiryUrgencyScore;
    }
    return b.matchScore - a.matchScore;
  });

  return results;
}
