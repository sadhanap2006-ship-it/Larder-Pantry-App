import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Camera, 
  Receipt, 
  Search, 
  Filter, 
  Snowflake, 
  ThermometerSnowflake, 
  Package, 
  Sparkles, 
  AlertCircle, 
  Clock, 
  MoreVertical, 
  Utensils, 
  Trash2, 
  Edit3, 
  ArrowUpDown,
  CheckCircle,
  Flame
} from 'lucide-react';
import { PantryItem, StorageLocation } from '../types';
import { getDaysUntil } from '../utils/recipeMatcher';
import { addDaysToDate } from '../utils/receiptParser';
import confetti from 'canvas-confetti';

interface PantryListProps {
  items: PantryItem[];
  onAddItem: () => void;
  onScanExpiry: () => void;
  onScanReceipt: () => void;
  onUpdateItem: (item: PantryItem) => void;
  onDeleteItem: (id: string) => void;
  onOpenCheckIn: () => void;
}

export const PantryList: React.FC<PantryListProps> = ({
  items,
  onAddItem,
  onScanExpiry,
  onScanReceipt,
  onUpdateItem,
  onDeleteItem,
  onOpenCheckIn,
}) => {
  const [selectedLocation, setSelectedLocation] = useState<StorageLocation | 'all'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<'all' | 'expired' | 'urgent' | 'fresh'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'expiry' | 'name' | 'added'>('expiry');

  // Compute urgent stats
  const stats = useMemo(() => {
    let expired = 0;
    let urgent = 0; // <= 2 days
    let soon = 0;   // 3-5 days
    let fresh = 0;

    for (const item of items) {
      const days = getDaysUntil(item.expiryDate);
      if (days < 0) expired++;
      else if (days <= 2) urgent++;
      else if (days <= 5) soon++;
      else fresh++;
    }

    return { expired, urgent, soon, fresh, total: items.length };
  }, [items]);

  // Filtered and sorted items
  const displayedItems = useMemo(() => {
    return items
      .filter((item) => {
        // Location filter
        if (selectedLocation !== 'all' && item.location !== selectedLocation) {
          return false;
        }

        // Urgency filter
        const days = getDaysUntil(item.expiryDate);
        if (urgencyFilter === 'expired' && days >= 0) return false;
        if (urgencyFilter === 'urgent' && (days < 0 || days > 3)) return false;
        if (urgencyFilter === 'fresh' && days <= 3) return false;

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = item.name.toLowerCase().includes(q);
          const matchCat = item.category.toLowerCase().includes(q);
          const matchNotes = item.notes?.toLowerCase().includes(q);
          if (!matchName && !matchCat && !matchNotes) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'expiry') {
          return a.expiryDate.localeCompare(b.expiryDate);
        } else if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        } else {
          return b.addedDate.localeCompare(a.addedDate);
        }
      });
  }, [items, selectedLocation, urgencyFilter, searchQuery, sortBy]);

  const handleQuantityChange = (item: PantryItem, delta: number) => {
    const newQty = Math.max(0, item.quantity + delta);
    if (newQty === 0) {
      confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 } });
      onDeleteItem(item.id);
    } else {
      onUpdateItem({ ...item, quantity: newQty });
    }
  };

  const handleMoveToFreezer = (item: PantryItem) => {
    // Moving to freezer dramatically extends shelf life (+90 days)
    const newExpiry = addDaysToDate(90);
    onUpdateItem({
      ...item,
      location: 'freezer',
      expiryDate: newExpiry,
      notes: (item.notes ? item.notes + ' • ' : '') + 'Frozen to preserve freshness',
    });
  };

  const getLocationIcon = (loc: StorageLocation) => {
    switch (loc) {
      case 'fridge': return '🥛 Fridge';
      case 'freezer': return '🧊 Freezer';
      case 'pantry': return '🌾 Pantry';
      case 'spices': return '🧂 Spices';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Waste Reduction Top Banner if items are expiring */}
      {(stats.expired > 0 || stats.urgent > 0) && (
        <div className="bg-gradient-to-r from-amber-500/10 via-terracotta-500/10 to-amber-500/10 border border-terracotta-200/80 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-terracotta-100 text-terracotta-700 rounded-xl">
              <Flame className="w-5 h-5 text-terracotta-600 animate-pulse" />
            </div>
            <div>
              <h4 className="font-display font-bold text-base text-stone-900">
                {stats.expired > 0 && stats.urgent > 0
                  ? `${stats.expired} expired & ${stats.urgent} item${stats.urgent > 1 ? 's' : ''} expiring soon!`
                  : stats.expired > 0
                  ? `${stats.expired} item${stats.expired > 1 ? 's have' : ' has'} expired!`
                  : `${stats.urgent} item${stats.urgent > 1 ? 's' : ''} expiring in the next 48 hours!`}
              </h4>
              <p className="text-xs sm:text-sm text-stone-600">
                Use what expires first! Check out recipe suggestions to save these ingredients before they spoil.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenCheckIn}
            className="px-4 py-2 bg-terracotta-600 hover:bg-terracotta-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition shadow-sm whitespace-nowrap"
          >
            Quick Check-In
          </button>
        </div>
      )}

      {/* Main Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Digital Pantry
          </h2>
          <p className="text-sm text-stone-500 font-sans">
            {items.length} items logged across household storage locations
          </p>
        </div>

        {/* 3 Scanning & Add Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onScanExpiry}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm"
            title="Scan printed expiration date with camera OCR"
          >
            <Camera className="w-4 h-4 text-emerald-700" />
            <span>Scan Expiry</span>
          </button>

          <button
            onClick={onScanReceipt}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm"
            title="Scan grocery receipt with OCR & fuzzy matching"
          >
            <Receipt className="w-4 h-4 text-amber-700" />
            <span>Scan Receipt</span>
          </button>

          <button
            onClick={onAddItem}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-forest-800 hover:bg-forest-900 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-md shadow-forest-900/10"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-oat-200 shadow-sm space-y-3">
        
        {/* Storage Location Tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto pb-1 scrollbar-none border-b border-oat-200">
          {(['all', 'fridge', 'freezer', 'pantry', 'spices'] as const).map((loc) => (
            <button
              key={loc}
              onClick={() => setSelectedLocation(loc)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                selectedLocation === loc
                  ? 'bg-forest-100 text-forest-900 font-semibold shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-oat-50'
              }`}
            >
              {loc === 'all' ? '✨ All Locations' : getLocationIcon(loc)}
            </button>
          ))}
        </div>

        {/* Urgency and Search row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1">
          {/* Urgency Badges */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setUrgencyFilter('all')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                urgencyFilter === 'all'
                  ? 'bg-stone-800 text-white border-stone-800'
                  : 'bg-white text-stone-600 border-oat-300 hover:bg-oat-50'
              }`}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setUrgencyFilter('urgent')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                urgencyFilter === 'urgent'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }`}
            >
              Expiring Soon ({stats.urgent + stats.soon})
            </button>
            <button
              onClick={() => setUrgencyFilter('expired')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                urgencyFilter === 'expired'
                  ? 'bg-terracotta-600 text-white border-terracotta-600'
                  : 'bg-terracotta-50 text-terracotta-800 border-terracotta-200 hover:bg-terracotta-100'
              }`}
            >
              Expired ({stats.expired})
            </button>
            <button
              onClick={() => setUrgencyFilter('fresh')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                urgencyFilter === 'fresh'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              Fresh ({stats.fresh})
            </button>
          </div>

          {/* Search and Sort */}
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 md:w-56">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pantry..."
                className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl border border-stone-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs sm:text-sm py-1.5 px-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 focus:outline-none focus:ring-1 focus:ring-forest-600"
            >
              <option value="expiry">Sort: Expiry Date</option>
              <option value="name">Sort: Name (A-Z)</option>
              <option value="added">Sort: Recently Added</option>
            </select>
          </div>
        </div>

      </div>

      {/* Pantry Grid Cards */}
      {displayedItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-oat-300 p-8">
          <Package className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-stone-800">
            No items match this view
          </h3>
          <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto mt-1 mb-5">
            Try adjusting your location or urgency filters, or add new groceries via receipt scanning or manual entry.
          </p>
          <button
            onClick={onAddItem}
            className="px-4 py-2 bg-forest-800 text-white rounded-xl text-xs sm:text-sm font-semibold hover:bg-forest-900 transition"
          >
            Add New Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedItems.map((item) => {
            const daysLeft = getDaysUntil(item.expiryDate);

            // Determine badge styling based on days remaining
            let badgeBg = 'bg-emerald-50 text-emerald-800 border-emerald-200';
            let badgeText = `${daysLeft} days left`;
            let isWarning = false;

            if (daysLeft < 0) {
              badgeBg = 'bg-red-50 text-red-700 border-red-200 font-bold';
              badgeText = `Expired ${Math.abs(daysLeft)}d ago`;
              isWarning = true;
            } else if (daysLeft === 0) {
              badgeBg = 'bg-red-500 text-white border-red-600 font-bold animate-pulse';
              badgeText = 'Expires TODAY!';
              isWarning = true;
            } else if (daysLeft === 1) {
              badgeBg = 'bg-amber-500 text-white border-amber-600 font-bold';
              badgeText = 'Expires Tomorrow';
              isWarning = true;
            } else if (daysLeft <= 3) {
              badgeBg = 'bg-amber-100 text-amber-900 border-amber-300 font-semibold';
              badgeText = `${daysLeft} days left`;
            }

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-oat-200 shadow-sm hover:shadow-md transition flex flex-col justify-between relative group"
              >
                <div>
                  {/* Top Badges Row */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[11px] font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md">
                      {item.category}
                    </span>

                    <span className={`text-xs px-2.5 py-0.5 rounded-full border ${badgeBg} flex items-center space-x-1`}>
                      <Clock className="w-3 h-3" />
                      <span>{badgeText}</span>
                    </span>
                  </div>

                  {/* Item Name & Details */}
                  <h3 className="font-display text-lg font-bold text-stone-900 group-hover:text-forest-900 transition">
                    {item.name}
                  </h3>

                  <div className="flex items-center space-x-2 text-xs text-stone-500 mt-1 font-sans">
                    <span>{getLocationIcon(item.location)}</span>
                    <span>•</span>
                    <span>Best by {item.expiryDate}</span>
                  </div>

                  {item.notes && (
                    <p className="text-xs text-stone-500 italic mt-2 line-clamp-1 bg-[#FAF8F5] px-2 py-1 rounded">
                      "{item.notes}"
                    </p>
                  )}
                </div>

                {/* Bottom Actions: Quantity and Quick Buttons */}
                <div className="pt-4 mt-4 border-t border-oat-200 flex items-center justify-between">
                  {/* Quantity Counter */}
                  <div className="flex items-center space-x-2 bg-oat-100 px-2 py-1 rounded-xl border border-oat-200">
                    <button
                      onClick={() => handleQuantityChange(item, -1)}
                      className="w-6 h-6 flex items-center justify-center rounded-lg bg-white text-stone-700 hover:bg-stone-200 text-sm font-bold shadow-xs transition"
                      title="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold text-stone-800 min-w-[2.5rem] text-center">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      onClick={() => handleQuantityChange(item, 1)}
                      className="w-6 h-6 flex items-center justify-center rounded-lg bg-white text-stone-700 hover:bg-stone-200 text-sm font-bold shadow-xs transition"
                      title="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  {/* Action Icons */}
                  <div className="flex items-center space-x-1">
                    {item.location !== 'freezer' && (
                      <button
                        onClick={() => handleMoveToFreezer(item)}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg transition"
                        title="Freeze (extends shelf life +90 days)"
                      >
                        <Snowflake className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      onClick={() => {
                        confetti({ particleCount: 25, spread: 45, origin: { y: 0.8 } });
                        onDeleteItem(item.id);
                      }}
                      className="p-1.5 text-forest-700 hover:bg-forest-50 rounded-lg transition"
                      title="Mark as used / eaten"
                    >
                      <Utensils className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => onDeleteItem(item.id)}
                      className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
