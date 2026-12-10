import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  ChefHat, 
  Clock, 
  Users, 
  Check, 
  Plus, 
  AlertTriangle, 
  Filter, 
  ArrowRight, 
  ShoppingCart, 
  Flame,
  Calendar,
  X
} from 'lucide-react';
import { DietaryTag, PantryItem, Recipe, RecipeIngredient, RecipeMatchResult } from '../types';
import { matchAndRankRecipes } from '../utils/recipeMatcher';
import confetti from 'canvas-confetti';

interface RecipeRecommenderProps {
  pantryItems: PantryItem[];
  onAddMissingToShoppingList: (ingredients: RecipeIngredient[], recipeTitle: string) => void;
  onAddToMealPlan?: (recipe: Recipe) => void;
}

const DIETARY_OPTIONS: { tag: DietaryTag; label: string; emoji: string }[] = [
  { tag: 'vegetarian', label: 'Vegetarian', emoji: '🥦' },
  { tag: 'vegan', label: 'Vegan', emoji: '🌱' },
  { tag: 'high-protein', label: 'High Protein', emoji: '💪' },
  { tag: 'gluten-free', label: 'Gluten-Free', emoji: '🌾' },
  { tag: 'dairy-free', label: 'Dairy-Free', emoji: '🥛' },
  { tag: 'quick-meal', label: 'Quick (<20 min)', emoji: '⚡' },
  { tag: 'low-carb', label: 'Low Carb', emoji: '🥑' },
];

export const RecipeRecommender: React.FC<RecipeRecommenderProps> = ({
  pantryItems,
  onAddMissingToShoppingList,
  onAddToMealPlan,
}) => {
  const [selectedTags, setSelectedTags] = useState<DietaryTag[]>([]);
  const [onlyPantryAvailable, setOnlyPantryAvailable] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeMatchResult | null>(null);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  // Compute matches prioritized by expiration urgency
  const rankedResults = useMemo(() => {
    return matchAndRankRecipes(pantryItems, [], {
      dietaryTags: selectedTags,
      onlyPantryAvailable,
    });
  }, [pantryItems, selectedTags, onlyPantryAvailable]);

  // Count expiring ingredients in pantry
  const expiringIngredients = useMemo(() => {
    return pantryItems.filter(item => {
      const days = Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      return days <= 3 && days >= 0;
    });
  }, [pantryItems]);

  const toggleTag = (tag: DietaryTag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleAddMissing = (result: RecipeMatchResult, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (result.missingIngredients.length === 0) return;
    onAddMissingToShoppingList(result.missingIngredients, result.recipe.title);
    setAddedNotice(`Added ${result.missingIngredients.length} ingredients to Shopping List!`);
    setTimeout(() => setAddedNotice(null), 3000);
  };

  return (
    <div className="space-y-6">
      
      {/* Hero Notice: Expiry-Aware Strategy */}
      <div className="bg-gradient-to-r from-forest-900 to-forest-800 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="max-w-2xl relative z-10">
          <div className="flex items-center space-x-2 text-forest-200 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>AI Expiry-Priority Culinary Engine</span>
          </div>

          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mb-3">
            Cook What Expires First
          </h2>

          <p className="text-forest-100 text-sm sm:text-base leading-relaxed">
            Instead of generic recipe ideas, Larder checks what's actually sitting in your fridge and ranks dishes that rescue food on the brink of spoiling first.
          </p>

          {expiringIngredients.length > 0 && (
            <div className="mt-4 flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20 text-xs sm:text-sm">
              <Flame className="w-4 h-4 text-amber-400 flex-shrink-0 animate-pulse" />
              <span>
                You have <strong className="text-amber-300">{expiringIngredients.length} item{expiringIngredients.length > 1 ? 's' : ''}</strong> expiring soon ({expiringIngredients.map(i => i.name).slice(0, 3).join(', ')}). The top recipes below will use them up!
              </span>
            </div>
          )}
        </div>

        {/* Decorative background element */}
        <div className="absolute -right-8 -bottom-8 w-56 h-56 rounded-full bg-forest-700/30 blur-2xl pointer-events-none" />
      </div>

      {/* Shopping List Feedback Toast */}
      {addedNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900 text-white px-5 py-3 rounded-2xl shadow-xl border border-stone-700 flex items-center space-x-2 animate-bounce">
          <Check className="w-4 h-4 text-emerald-400" />
          <span className="text-sm font-semibold">{addedNotice}</span>
        </div>
      )}

      {/* Dietary Filters & Search Toolbar */}
      <div className="bg-white rounded-2xl p-4 border border-oat-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5 text-stone-500" />
            <span>Dietary & Lifestyle Filters</span>
          </span>

          <label className="flex items-center space-x-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyPantryAvailable}
              onChange={(e) => setOnlyPantryAvailable(e.target.checked)}
              className="rounded text-forest-700 focus:ring-forest-600 h-4 w-4"
            />
            <span>Only dishes with ingredients I have (&ge;65%)</span>
          </label>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {DIETARY_OPTIONS.map((opt) => {
            const active = selectedTags.includes(opt.tag);
            return (
              <button
                key={opt.tag}
                onClick={() => toggleTag(opt.tag)}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-forest-800 text-white shadow-xs'
                    : 'bg-[#FAF8F5] text-stone-700 border border-oat-300 hover:bg-oat-100'
                }`}
              >
                <span>{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipe Cards Grid */}
      {rankedResults.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-oat-300 p-8">
          <ChefHat className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-stone-800">
            No recipes matched these dietary filters
          </h3>
          <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto mt-1 mb-4">
            Try clearing some dietary filters or unchecking "Only dishes with ingredients I have".
          </p>
          <button
            onClick={() => { setSelectedTags([]); setOnlyPantryAvailable(false); }}
            className="px-4 py-2 bg-stone-800 text-white text-xs font-semibold rounded-xl"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rankedResults.map((result) => {
            const { recipe, matchScore, expiryUrgencyScore, availableIngredients, missingIngredients } = result;

            // Check if it uses any imminent-expiring ingredients
            const expiringRescues = availableIngredients.filter(i => i.daysUntilExpiry <= 2);

            return (
              <div
                key={recipe.id}
                onClick={() => setSelectedRecipe(result)}
                className="bg-white rounded-3xl border border-oat-200 overflow-hidden shadow-sm hover:shadow-lg transition cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  {/* Recipe Image with Match Badge */}
                  <div className="relative h-44 w-full overflow-hidden bg-stone-100">
                    <img
                      src={recipe.imageUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=600&q=80'}
                      alt={recipe.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    
                    {/* Top Overlay Badges */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-md ${
                        matchScore >= 80 
                          ? 'bg-emerald-600 text-white' 
                          : matchScore >= 50 
                          ? 'bg-amber-500 text-white' 
                          : 'bg-stone-800/80 text-white backdrop-blur-xs'
                      }`}>
                        {matchScore}% in Pantry
                      </span>

                      <div className="flex items-center space-x-1 bg-black/60 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-xs font-medium">
                        <Clock className="w-3.5 h-3.5 text-stone-300" />
                        <span>{recipe.cookTimeMinutes + recipe.prepTimeMinutes}m</span>
                      </div>
                    </div>

                    {/* Expiry Rescue Banner over image bottom */}
                    {expiringRescues.length > 0 && (
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-stone-950/90 via-stone-950/70 to-transparent p-3 pt-6 text-white flex items-center space-x-1.5 text-xs font-semibold">
                        <Flame className="w-4 h-4 text-terracotta-400 flex-shrink-0 animate-pulse" />
                        <span className="truncate">
                          Rescues {expiringRescues.map(i => i.pantryItem.name).join(', ')}!
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5">
                    <div className="flex items-center gap-1.5 flex-wrap mb-2">
                      {recipe.dietaryTags.slice(0, 3).map(tag => (
                        <span key={tag} className="text-[10px] uppercase font-bold text-forest-800 bg-forest-50 px-2 py-0.5 rounded-md border border-forest-200">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <h3 className="font-display text-xl font-bold text-stone-900 group-hover:text-forest-900 transition leading-snug">
                      {recipe.title}
                    </h3>

                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                      {recipe.description}
                    </p>

                    {/* Ingredients summary */}
                    <div className="mt-4 pt-3 border-t border-oat-200 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-stone-600">
                        Ingredients Check ({availableIngredients.length}/{recipe.ingredients.filter(i => !i.isPantryStaple).length} ready)
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {availableIngredients.map((item, idx) => (
                          <span 
                            key={idx} 
                            className={`inline-flex items-center space-x-1 text-[11px] px-2 py-0.5 rounded-md border ${
                              item.daysUntilExpiry <= 2 
                                ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold' 
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            }`}
                          >
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>{item.pantryItem.name}</span>
                            {item.daysUntilExpiry <= 2 && (
                              <span className="text-[9px] text-amber-700">({item.daysUntilExpiry}d left)</span>
                            )}
                          </span>
                        ))}
                      </div>

                      {missingIngredients.length > 0 && (
                        <div className="text-[11px] text-stone-400 mt-1 flex items-center space-x-1">
                          <span>Missing:</span>
                          <span className="text-stone-600 font-medium">
                            {missingIngredients.map(m => m.name).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {/* Card Footer: Add Missing or View Recipe */}
                <div className="p-4 pt-2 border-t border-oat-200 bg-[#FAF8F5] flex items-center justify-between">
                  {missingIngredients.length > 0 ? (
                    <button
                      onClick={(e) => handleAddMissing(result, e)}
                      className="text-xs font-semibold text-stone-700 hover:text-forest-800 flex items-center space-x-1 transition"
                      title="Add missing items to your shopping list"
                    >
                      <ShoppingCart className="w-3.5 h-3.5 text-forest-700" />
                      <span>+ {missingIngredients.length} to Shopping List</span>
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-emerald-700 flex items-center space-x-1">
                      <Check className="w-3.5 h-3.5" />
                      <span>Ready to Cook!</span>
                    </span>
                  )}

                  <span className="text-xs font-bold text-forest-800 group-hover:translate-x-0.5 transition-transform flex items-center space-x-1">
                    <span>View Recipe</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-oat-200 relative max-h-[92vh] overflow-y-auto">
            
            <button
              onClick={() => setSelectedRecipe(null)}
              className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition z-10"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="mb-4">
              <div className="flex items-center gap-2 flex-wrap mb-2">
                {selectedRecipe.recipe.dietaryTags.map(tag => (
                  <span key={tag} className="text-xs font-bold uppercase tracking-wider text-forest-800 bg-forest-100 px-2.5 py-0.5 rounded-md">
                    {tag}
                  </span>
                ))}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                {selectedRecipe.recipe.title}
              </h3>
              <p className="text-sm text-stone-600 mt-1">
                {selectedRecipe.recipe.description}
              </p>

              <div className="flex items-center space-x-4 text-xs font-medium text-stone-500 mt-3">
                <div className="flex items-center space-x-1">
                  <Clock className="w-4 h-4 text-stone-400" />
                  <span>Prep: {selectedRecipe.recipe.prepTimeMinutes}m • Cook: {selectedRecipe.recipe.cookTimeMinutes}m</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Users className="w-4 h-4 text-stone-400" />
                  <span>Serves {selectedRecipe.recipe.servings}</span>
                </div>
              </div>
            </div>

            {/* Ingredients Checklist */}
            <div className="my-6 bg-[#FAF8F5] p-5 rounded-2xl border border-oat-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-display text-base font-bold text-stone-900">
                  Ingredients Checklist
                </h4>
                {selectedRecipe.missingIngredients.length > 0 && (
                  <button
                    onClick={() => handleAddMissing(selectedRecipe)}
                    className="text-xs font-bold text-forest-800 hover:underline flex items-center space-x-1"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add {selectedRecipe.missingIngredients.length} Missing to Shopping List</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {selectedRecipe.recipe.ingredients.map((ing, i) => {
                  const isAvailable = selectedRecipe.availableIngredients.some(a => a.recipeIngredient.name === ing.name);
                  return (
                    <div 
                      key={i} 
                      className={`p-2 rounded-xl flex items-center justify-between border ${
                        isAvailable 
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 font-medium' 
                          : ing.isPantryStaple
                          ? 'bg-stone-50 border-stone-200 text-stone-600'
                          : 'bg-white border-stone-200 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        {isAvailable ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-stone-300 flex-shrink-0" />
                        )}
                        <span>{ing.name}</span>
                      </div>
                      <span className="text-stone-400 font-sans">{ing.amount}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step-by-Step Instructions */}
            <div className="space-y-4">
              <h4 className="font-display text-base font-bold text-stone-900">
                Cooking Instructions
              </h4>
              <ol className="space-y-3">
                {selectedRecipe.recipe.instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start space-x-3 text-sm text-stone-700 font-sans">
                    <span className="w-6 h-6 rounded-full bg-forest-800 text-white font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Footer */}
            <div className="mt-8 pt-4 border-t border-oat-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="px-5 py-2.5 text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition"
              >
                Close
              </button>

              {onAddToMealPlan && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToMealPlan(selectedRecipe.recipe);
                    setSelectedRecipe(null);
                  }}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-forest-800 hover:bg-forest-900 rounded-xl transition shadow-md shadow-forest-900/10 flex items-center space-x-2"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Add to Weekly Meal Plan</span>
                </button>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
