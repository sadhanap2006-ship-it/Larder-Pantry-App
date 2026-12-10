import React, { useState } from 'react';
import { X, Search, Calendar, MapPin, Tag, Sparkles } from 'lucide-react';
import { PantryItem, StorageLocation } from '../types';
import { GROCERY_DICTIONARY } from '../data/groceryDictionary';
import { addDaysToDate } from '../utils/receiptParser';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: PantryItem) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [location, setLocation] = useState<StorageLocation>('fridge');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('items');
  const [expiryDate, setExpiryDate] = useState(addDaysToDate(7));
  const [notes, setNotes] = useState('');
  const [suggestions, setSuggestions] = useState<typeof GROCERY_DICTIONARY>([]);

  if (!isOpen) return null;

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (val.trim().length > 1) {
      const q = val.toLowerCase();
      const matches = GROCERY_DICTIONARY.filter(
        p => p.name.toLowerCase().includes(q) || p.aliases.some(a => a.toLowerCase().includes(q))
      ).slice(0, 5);
      setSuggestions(matches);
    } else {
      setSuggestions([]);
    }
  };

  const selectSuggestion = (prod: typeof GROCERY_DICTIONARY[0]) => {
    setName(prod.name);
    setCategory(prod.category);
    setLocation(prod.defaultLocation);
    setUnit(prod.unit);
    setExpiryDate(addDaysToDate(prod.defaultShelfLifeDays));
    setSuggestions([]);
  };

  const handleQuickDays = (days: number) => {
    setExpiryDate(addDaysToDate(days));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: PantryItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      category: category.trim() || 'Groceries',
      location,
      quantity,
      unit,
      expiryDate,
      addedDate: new Date().toISOString().split('T')[0],
      notes: notes.trim() || undefined,
    };

    onSave(newItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-oat-200 relative max-h-[90vh] overflow-y-auto">
        
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-display text-2xl font-bold text-stone-900 mb-1">
          Add Pantry Item
        </h3>
        <p className="text-xs sm:text-sm text-stone-500 mb-6 font-sans">
          Type an ingredient to auto-fill category, typical shelf life, and storage location.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Name & Autocomplete */}
          <div className="relative">
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
              Item Name *
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                placeholder="e.g. Baby Spinach, Whole Milk, Chicken Breasts..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600 text-sm font-medium"
                required
                autoFocus
              />
            </div>

            {suggestions.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white rounded-xl border border-stone-200 shadow-lg overflow-hidden divide-y divide-stone-100">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectSuggestion(s)}
                    className="w-full text-left px-3.5 py-2 hover:bg-forest-50 flex items-center justify-between text-xs transition"
                  >
                    <div>
                      <span className="font-bold text-stone-800">{s.name}</span>
                      <span className="text-stone-400 ml-1.5">({s.category})</span>
                    </div>
                    <span className="text-forest-700 font-semibold bg-forest-100 px-2 py-0.5 rounded text-[10px]">
                      ~{s.defaultShelfLifeDays}d shelf life
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Location & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Storage Location
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value as StorageLocation)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-forest-600"
              >
                <option value="fridge">🥛 Fridge</option>
                <option value="freezer">🧊 Freezer</option>
                <option value="pantry">🌾 Pantry</option>
                <option value="spices">🧂 Spices & Condiments</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Produce, Dairy, Meat..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
          </div>

          {/* Quantity & Unit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Quantity
              </label>
              <input
                type="number"
                min="0.1"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 1)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
                Unit
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="items, box, gal, lbs..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
          </div>

          {/* Expiry Date with quick buttons */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider">
                Expiration / Best By Date *
              </label>
              <span className="text-[11px] text-stone-400 font-sans">Quick presets:</span>
            </div>

            <div className="flex items-center gap-1.5 mb-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleQuickDays(3)}
                className="px-2 py-0.5 text-[11px] font-semibold bg-oat-100 hover:bg-oat-200 text-stone-700 rounded-md border border-oat-300 transition"
              >
                +3 Days
              </button>
              <button
                type="button"
                onClick={() => handleQuickDays(7)}
                className="px-2 py-0.5 text-[11px] font-semibold bg-oat-100 hover:bg-oat-200 text-stone-700 rounded-md border border-oat-300 transition"
              >
                +1 Week
              </button>
              <button
                type="button"
                onClick={() => handleQuickDays(14)}
                className="px-2 py-0.5 text-[11px] font-semibold bg-oat-100 hover:bg-oat-200 text-stone-700 rounded-md border border-oat-300 transition"
              >
                +2 Weeks
              </button>
              <button
                type="button"
                onClick={() => handleQuickDays(30)}
                className="px-2 py-0.5 text-[11px] font-semibold bg-oat-100 hover:bg-oat-200 text-stone-700 rounded-md border border-oat-300 transition"
              >
                +1 Month
              </button>
              <button
                type="button"
                onClick={() => handleQuickDays(180)}
                className="px-2 py-0.5 text-[11px] font-semibold bg-oat-100 hover:bg-oat-200 text-stone-700 rounded-md border border-oat-300 transition"
              >
                +6 Months
              </button>
            </div>

            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
              required
            />
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Opened on Monday, organic brand..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          {/* Submit */}
          <div className="pt-2 flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 text-sm font-semibold text-white bg-forest-800 hover:bg-forest-900 rounded-xl transition shadow-md shadow-forest-900/10"
            >
              Save to Pantry
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
