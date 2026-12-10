import React, { useState } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Trash2, 
  Check, 
  CheckCircle2, 
  Package, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { ShoppingItem, PantryItem } from '../types';
import { GROCERY_DICTIONARY } from '../data/groceryDictionary';
import { addDaysToDate } from '../utils/receiptParser';
import confetti from 'canvas-confetti';

interface ShoppingListModalProps {
  shoppingList: ShoppingItem[];
  onUpdateList: (list: ShoppingItem[]) => void;
  onBulkAddToPantry: (items: PantryItem[]) => void;
}

export const ShoppingListModal: React.FC<ShoppingListModalProps> = ({
  shoppingList,
  onUpdateList,
  onBulkAddToPantry,
}) => {
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    // Guess category from dictionary
    const match = GROCERY_DICTIONARY.find(g => 
      g.name.toLowerCase().includes(newItemName.trim().toLowerCase())
    );
    const category = match ? match.category : 'Groceries';

    const newItem: ShoppingItem = {
      id: `shop-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newItemName.trim(),
      quantity: newItemQty.trim() || '1',
      category,
      checked: false,
    };

    onUpdateList([...shoppingList, newItem]);
    setNewItemName('');
    setNewItemQty('1');
  };

  const toggleCheck = (id: string) => {
    const updated = shoppingList.map(item =>
      item.id === id ? { ...item, checked: !item.checked } : item
    );
    onUpdateList(updated);
  };

  const handleDelete = (id: string) => {
    onUpdateList(shoppingList.filter(item => item.id !== id));
  };

  const handleClearChecked = () => {
    onUpdateList(shoppingList.filter(item => !item.checked));
  };

  // Convert checked items directly into pantry groceries!
  const handleMoveCheckedToPantry = () => {
    const checkedItems = shoppingList.filter(i => i.checked);
    if (checkedItems.length === 0) return;

    const today = new Date().toISOString().split('T')[0];

    const newPantryItems: PantryItem[] = checkedItems.map(i => {
      const match = GROCERY_DICTIONARY.find(g => g.name.toLowerCase().includes(i.name.toLowerCase()));
      const defaultShelfLife = match ? match.defaultShelfLifeDays : 7;
      const defaultLocation = match ? match.defaultLocation : 'fridge';
      const defaultUnit = match ? match.unit : 'items';

      return {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        name: i.name,
        category: i.category || 'Groceries',
        location: defaultLocation,
        quantity: 1,
        unit: defaultUnit,
        expiryDate: addDaysToDate(defaultShelfLife),
        addedDate: today,
        notes: 'Added from Shopping List',
      };
    });

    confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });
    onBulkAddToPantry(newPantryItems);
    handleClearChecked();
  };

  const checkedCount = shoppingList.filter(i => i.checked).length;

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-forest-800 text-xs font-bold uppercase tracking-wider mb-1">
            <ShoppingCart className="w-4 h-4 text-forest-600" />
            <span>Shared Household Cart</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Shopping List
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Automatically synced with recipes and weekly meal planning.
          </p>
        </div>

        {checkedCount > 0 && (
          <button
            onClick={handleMoveCheckedToPantry}
            className="px-4 py-2.5 bg-forest-800 hover:bg-forest-900 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-md shadow-forest-900/10 flex items-center space-x-2"
          >
            <Package className="w-4 h-4" />
            <span>Transfer {checkedCount} Bought Items to Pantry</span>
          </button>
        )}
      </div>

      {/* Quick Add Bar */}
      <form onSubmit={handleAddItem} className="bg-white p-3 rounded-2xl border border-oat-200 shadow-sm flex items-center gap-2">
        <input
          type="text"
          value={newItemName}
          onChange={(e) => setNewItemName(e.target.value)}
          placeholder="Add grocery item (e.g. Sourdough bread, Oat milk)..."
          className="flex-1 px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-forest-600"
          required
        />
        <input
          type="text"
          value={newItemQty}
          onChange={(e) => setNewItemQty(e.target.value)}
          placeholder="Qty (e.g. 2, 1 loaf)"
          className="w-24 sm:w-32 px-3 py-2 text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-forest-600"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-forest-800 hover:bg-forest-900 text-white font-semibold text-sm rounded-xl transition flex items-center space-x-1"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add</span>
        </button>
      </form>

      {/* Shopping List Items */}
      {shoppingList.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-oat-300 p-8">
          <ShoppingCart className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-stone-800">
            Shopping list is empty!
          </h3>
          <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto mt-1">
            Browse recipes to automatically add missing ingredients, or type items above.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-oat-200 overflow-hidden shadow-sm divide-y divide-oat-200">
          {shoppingList.map((item) => (
            <div
              key={item.id}
              className={`p-4 flex items-center justify-between transition ${
                item.checked ? 'bg-stone-50/70 opacity-60' : 'bg-white'
              }`}
            >
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleCheck(item.id)}
                  className="h-5 w-5 rounded text-forest-700 focus:ring-forest-600 cursor-pointer"
                />
                <div>
                  <span className={`text-sm font-semibold text-stone-900 ${item.checked ? 'line-through text-stone-400' : ''}`}>
                    {item.name}
                  </span>
                  <div className="text-xs text-stone-400 flex items-center space-x-2">
                    <span>{item.quantity}</span>
                    <span>•</span>
                    <span>{item.category}</span>
                    {item.addedFromRecipe && (
                      <>
                        <span>•</span>
                        <span className="text-forest-700">for {item.addedFromRecipe}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleDelete(item.id)}
                className="p-1.5 text-stone-300 hover:text-red-500 transition rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          <div className="p-3 bg-[#FAF8F5] flex items-center justify-between text-xs text-stone-500">
            <span>{checkedCount} of {shoppingList.length} items marked as bought</span>
            {checkedCount > 0 && (
              <button
                onClick={handleClearChecked}
                className="text-stone-500 hover:text-stone-800 underline"
              >
                Remove checked
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
