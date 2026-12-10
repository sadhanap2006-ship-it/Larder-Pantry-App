export type StorageLocation = 'fridge' | 'freezer' | 'pantry' | 'spices';

export type UrgencyLevel = 'expired' | 'urgent' | 'soon' | 'fresh';

export interface PantryItem {
  id: string;
  name: string;
  category: string;
  location: StorageLocation;
  quantity: number;
  unit: string;
  expiryDate: string; // ISO format YYYY-MM-DD
  addedDate: string;  // ISO format YYYY-MM-DD
  openedDate?: string;
  notes?: string;
  barcode?: string;
  confidenceScore?: number; // 0-1 from OCR if scanned
  lastCheckedDate?: string;
}

export interface GroceryProduct {
  name: string;
  aliases: string[];
  category: string;
  defaultLocation: StorageLocation;
  defaultShelfLifeDays: number;
  unit: string;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  category?: string;
  isPantryStaple?: boolean; // oil, salt, water, pepper
}

export type DietaryTag = 
  | 'vegetarian'
  | 'vegan'
  | 'high-protein'
  | 'gluten-free'
  | 'dairy-free'
  | 'quick-meal'
  | 'low-carb';

export interface Recipe {
  id: string;
  title: string;
  description: string;
  cookTimeMinutes: number;
  prepTimeMinutes: number;
  servings: number;
  dietaryTags: DietaryTag[];
  ingredients: RecipeIngredient[];
  instructions: string[];
  imageUrl?: string;
  source?: string;
}

export interface RecipeMatchResult {
  recipe: Recipe;
  matchScore: number;       // 0 - 100 percentage
  expiryUrgencyScore: number; // Higher if it uses ingredients expiring soonest
  availableIngredients: {
    recipeIngredient: RecipeIngredient;
    pantryItem: PantryItem;
    daysUntilExpiry: number;
  }[];
  missingIngredients: RecipeIngredient[];
}

export interface MealPlanDay {
  date: string; // YYYY-MM-DD
  dayName: string; // Monday, etc.
  breakfast?: Recipe;
  lunch?: Recipe;
  dinner?: Recipe;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
  addedFromRecipe?: string;
}

export interface DailyCheckInQuestion {
  id: string;
  item: PantryItem;
  question: string;
  reason: 'expiring_soon' | 'shelf_life_reached' | 'opened_recently';
  daysLeft: number;
}

export interface HouseholdRoom {
  code: string;
  name: string;
  items: PantryItem[];
  shoppingList: ShoppingItem[];
  mealPlan: MealPlanDay[];
  lastUpdated: string;
}

export type SyncMessage = 
  | { type: 'JOIN_ROOM'; roomCode: string }
  | { type: 'ROOM_STATE'; room: HouseholdRoom }
  | { type: 'ADD_ITEM'; item: PantryItem }
  | { type: 'UPDATE_ITEM'; item: PantryItem }
  | { type: 'DELETE_ITEM'; id: string }
  | { type: 'BULK_ADD_ITEMS'; items: PantryItem[] }
  | { type: 'UPDATE_SHOPPING_LIST'; shoppingList: ShoppingItem[] }
  | { type: 'UPDATE_MEAL_PLAN'; mealPlan: MealPlanDay[] };
