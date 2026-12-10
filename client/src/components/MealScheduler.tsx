import React, { useState } from 'react';
import { 
  Calendar, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  Clock, 
  ShoppingCart, 
  ChefHat, 
  Check, 
  X,
  Flame,
  Sparkles
} from 'lucide-react';
import { MealPlanDay, PantryItem, Recipe, RecipeIngredient } from '../types';
import { RECIPE_DATABASE } from '../data/recipeDatabase';
import { getDaysUntil, findMatchingPantryItem } from '../utils/recipeMatcher';

interface MealSchedulerProps {
  mealPlan: MealPlanDay[];
  pantryItems: PantryItem[];
  onUpdateMealPlan: (plan: MealPlanDay[]) => void;
  onAddMissingToShoppingList: (ingredients: RecipeIngredient[], recipeTitle: string) => void;
}

export const MealScheduler: React.FC<MealSchedulerProps> = ({
  mealPlan,
  pantryItems,
  onUpdateMealPlan,
  onAddMissingToShoppingList,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<{ date: string; slot: 'breakfast' | 'lunch' | 'dinner' } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleAssignRecipe = (recipe: Recipe) => {
    if (!selectedSlot) return;
    const updated = mealPlan.map(day => {
      if (day.date === selectedSlot.date) {
        return {
          ...day,
          [selectedSlot.slot]: recipe,
        };
      }
      return day;
    });
    onUpdateMealPlan(updated);
    setSelectedSlot(null);
  };

  const handleRemoveMeal = (date: string, slot: 'breakfast' | 'lunch' | 'dinner') => {
    const updated = mealPlan.map(day => {
      if (day.date === date) {
        const copy = { ...day };
        delete copy[slot];
        return copy;
      }
      return day;
    });
    onUpdateMealPlan(updated);
  };

  // Expiry Checker for a scheduled recipe
  const checkMealExpiryRisk = (recipe: Recipe, scheduledDateStr: string) => {
    const scheduledDate = new Date(scheduledDateStr);

    const warnings: string[] = [];

    for (const ing of recipe.ingredients) {
      if (ing.isPantryStaple) continue;
      const matched = findMatchingPantryItem(ing, pantryItems);
      if (matched) {
        const itemExpiry = new Date(matched.expiryDate);
        if (itemExpiry < scheduledDate) {
          warnings.push(`${matched.name} expires on ${matched.expiryDate}, before this scheduled meal!`);
        }
      }
    }

    return warnings;
  };

  // Add all missing ingredients for the whole week to shopping list
  const handleAddAllWeekMissing = () => {
    let totalAdded = 0;
    mealPlan.forEach(day => {
      (['breakfast', 'lunch', 'dinner'] as const).forEach(slot => {
        const r = day[slot];
        if (r) {
          const missing = r.ingredients.filter(ing => {
            if (ing.isPantryStaple) return false;
            return !findMatchingPantryItem(ing, pantryItems);
          });
          if (missing.length > 0) {
            onAddMissingToShoppingList(missing, r.title);
            totalAdded += missing.length;
          }
        }
      });
    });

    setNotice(`Synced weekly ingredients: added missing items to shopping list!`);
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-800 text-xs font-bold uppercase tracking-wider mb-1">
            <Calendar className="w-4 h-4 text-forest-600" />
            <span>Expiry-Aware Diet Scheduler</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Weekly Meal Planner
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Schedule meals with real pantry awareness: Larder flags ingredients that risk expiring before meal day.
          </p>
        </div>

        <button
          onClick={handleAddAllWeekMissing}
          className="px-4 py-2.5 bg-forest-800 hover:bg-forest-900 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-md shadow-forest-900/10 flex items-center space-x-2"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Sync Week to Shopping List</span>
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-100 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold flex items-center space-x-2 animate-fade-in">
          <Check className="w-4 h-4 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {/* 7-Day Planner Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
        {mealPlan.map((day, idx) => {
          const isToday = idx === 0;

          return (
            <div
              key={day.date}
              className={`rounded-2xl p-3 sm:p-4 border flex flex-col justify-between transition ${
                isToday 
                  ? 'bg-white border-forest-400 shadow-md ring-1 ring-forest-400/30' 
                  : 'bg-white/80 border-oat-200 shadow-xs hover:border-oat-300'
              }`}
            >
              <div>
                {/* Day Header */}
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-oat-200">
                  <div>
                    <span className="font-display font-bold text-sm text-stone-900 block">
                      {day.dayName}
                    </span>
                    <span className="text-[11px] text-stone-400 font-mono">
                      {day.date.slice(5)}
                    </span>
                  </div>
                  {isToday && (
                    <span className="text-[10px] font-bold uppercase bg-forest-100 text-forest-800 px-1.5 py-0.5 rounded">
                      Today
                    </span>
                  )}
                </div>

                {/* 3 Meal Slots: Breakfast, Lunch, Dinner */}
                <div className="space-y-3">
                  {(['breakfast', 'lunch', 'dinner'] as const).map(slot => {
                    const meal = day[slot];
                    const warnings = meal ? checkMealExpiryRisk(meal, day.date) : [];

                    return (
                      <div key={slot} className="bg-[#FAF8F5] p-2.5 rounded-xl border border-oat-200">
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-stone-600 mb-1">
                          <span>{slot}</span>
                          {meal && (
                            <button
                              onClick={() => handleRemoveMeal(day.date, slot)}
                              className="text-stone-600 hover:text-red-500 p-0.5"
                              title="Remove meal"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {meal ? (
                          <div>
                            <div className="font-display font-bold text-xs text-stone-900 line-clamp-2">
                              {meal.title}
                            </div>
                            <div className="text-[10px] text-stone-500 mt-0.5 flex items-center space-x-1">
                              <Clock className="w-3 h-3 text-stone-400" />
                              <span>{meal.cookTimeMinutes + meal.prepTimeMinutes}m</span>
                            </div>

                            {/* Expiry Risk Warning */}
                            {warnings.length > 0 && (
                              <div className="mt-1.5 p-1.5 rounded bg-amber-100/90 text-amber-900 border border-amber-300 text-[10px] font-medium flex items-start space-x-1">
                                <AlertTriangle className="w-3 h-3 text-amber-600 flex-shrink-0 mt-0.5" />
                                <span className="leading-tight">{warnings[0]}</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => setSelectedSlot({ date: day.date, slot })}
                            className="w-full py-1.5 border border-dashed border-stone-300 hover:border-forest-600 rounded-lg text-stone-400 hover:text-forest-800 text-[11px] font-medium flex items-center justify-center space-x-1 transition"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Plan meal</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Select Recipe Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-oat-200 relative max-h-[85vh] overflow-y-auto">
            
            <button
              onClick={() => setSelectedSlot(null)}
              className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-display text-xl font-bold text-stone-900 mb-1">
              Select Recipe for {selectedSlot.slot.toUpperCase()}
            </h3>
            <p className="text-xs text-stone-500 mb-4 font-sans">
              Choose from recipes tailored to your pantry:
            </p>

            <div className="space-y-2">
              {RECIPE_DATABASE.map(r => (
                <button
                  key={r.id}
                  onClick={() => handleAssignRecipe(r)}
                  className="w-full text-left p-3 rounded-xl border border-oat-200 bg-[#FAF8F5] hover:bg-forest-50 hover:border-forest-300 transition flex items-center justify-between group"
                >
                  <div>
                    <div className="font-display font-bold text-sm text-stone-800 group-hover:text-forest-900">
                      {r.title}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      Prep + Cook: {r.prepTimeMinutes + r.cookTimeMinutes}m • Serves {r.servings}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-forest-700 bg-forest-100 px-2.5 py-1 rounded-lg">
                    Select
                  </span>
                </button>
              ))}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
