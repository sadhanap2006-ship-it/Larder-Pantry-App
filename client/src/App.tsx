import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { Header } from './components/Header';
import { PantryList } from './components/PantryList';
import { AddItemModal } from './components/AddItemModal';
import { ExpiryScannerModal } from './components/ExpiryScannerModal';
import { ReceiptScannerModal } from './components/ReceiptScannerModal';
import { RecipeRecommender } from './components/RecipeRecommender';
import { MealScheduler } from './components/MealScheduler';
import { ShoppingListModal } from './components/ShoppingListModal';
import { DailyCheckInModal } from './components/DailyCheckInModal';

import { SyncClient, ConnectionStatus } from './utils/syncClient';
import { 
  HouseholdRoom, 
  PantryItem, 
  ShoppingItem, 
  MealPlanDay, 
  RecipeIngredient, 
  Recipe 
} from './types';
import { generateDailyCheckInQuestions } from './utils/dailyCheckIn';
import { getDaysUntil } from './utils/recipeMatcher';
import { addDaysToDate } from './utils/receiptParser';

// Default starter room
const DEFAULT_ROOM = 'PEACH-42';

export const App: React.FC = () => {
  const [roomCode, setRoomCode] = useState(() => {
    return localStorage.getItem('larder_last_room') || DEFAULT_ROOM;
  });

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [roomData, setRoomData] = useState<HouseholdRoom | null>(null);
  const [activeTab, setActiveTab] = useState<'pantry' | 'recipes' | 'planner' | 'shopping'>('pantry');

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isScanExpiryOpen, setIsScanExpiryOpen] = useState(false);
  const [isScanReceiptOpen, setIsScanReceiptOpen] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);

  // Sync client instance
  const syncClient = useMemo(() => new SyncClient(roomCode), [roomCode]);

  useEffect(() => {
    const unsubRoom = syncClient.subscribe((data) => {
      setRoomData(data);
    });
    const unsubStatus = syncClient.onStatusChange((st) => {
      setConnectionStatus(st);
    });

    return () => {
      unsubRoom();
      unsubStatus();
    };
  }, [syncClient]);

  const handleSwitchRoom = (newCode: string) => {
    const clean = newCode.trim().toUpperCase();
    if (clean && clean !== roomCode) {
      setRoomCode(clean);
      syncClient.setRoomCode(clean);
    }
  };

  const items = roomData?.items || [];
  const shoppingList = roomData?.shoppingList || [];
  const mealPlan = roomData?.mealPlan || [];

  // Expiration count for badges
  const expiringCount = useMemo(() => {
    return items.filter(item => {
      const days = getDaysUntil(item.expiryDate);
      return days <= 2;
    }).length;
  }, [items]);

  // Daily check-in questions
  const checkInQuestions = useMemo(() => {
    return generateDailyCheckInQuestions(items, 3);
  }, [items]);

  // Auto-open check-in once per session if urgent items exist
  useEffect(() => {
    const hasPrompted = sessionStorage.getItem('larder_checkin_prompted');
    if (!hasPrompted && checkInQuestions.length > 0) {
      sessionStorage.setItem('larder_checkin_prompted', 'true');
      // Delay slightly for smooth initial render
      const timer = setTimeout(() => {
        setIsCheckInOpen(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [checkInQuestions.length]);

  // Actions
  const handleAddItem = (item: PantryItem) => {
    syncClient.addItem(item);
  };

  const handleUpdateItem = (item: PantryItem) => {
    syncClient.updateItem(item);
  };

  const handleDeleteItem = (id: string) => {
    syncClient.deleteItem(id);
  };

  const handleBulkAddItems = (newItems: PantryItem[]) => {
    syncClient.bulkAddItems(newItems);
  };

  const handleUpdateShoppingList = (list: ShoppingItem[]) => {
    syncClient.updateShoppingList(list);
  };

  const handleUpdateMealPlan = (plan: MealPlanDay[]) => {
    syncClient.updateMealPlan(plan);
  };

  const handleAddMissingToShoppingList = (ingredients: RecipeIngredient[], recipeTitle: string) => {
    const newItems: ShoppingItem[] = ingredients.map(ing => ({
      id: `shop-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: ing.name,
      quantity: ing.amount || '1',
      category: ing.category || 'Produce',
      checked: false,
      addedFromRecipe: recipeTitle,
    }));
    syncClient.updateShoppingList([...shoppingList, ...newItems]);
  };

  // Daily Check-In response handlers
  const handleCheckInStillHave = (item: PantryItem, extendDays?: number) => {
    const today = new Date().toISOString().split('T')[0];
    let updatedExpiry = item.expiryDate;
    if (extendDays) {
      updatedExpiry = addDaysToDate(extendDays);
    }
    syncClient.updateItem({
      ...item,
      expiryDate: updatedExpiry,
      lastCheckedDate: today,
    });
  };

  const handleCheckInUsedUp = (item: PantryItem) => {
    syncClient.deleteItem(item.id);
  };

  const handleCheckInDiscarded = (item: PantryItem) => {
    syncClient.deleteItem(item.id);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 flex flex-col font-sans">
      
      {/* App Header */}
      <Header
        roomCode={roomCode}
        onSwitchRoom={handleSwitchRoom}
        connectionStatus={connectionStatus}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        expiringItemCount={expiringCount}
        pendingCheckInCount={checkInQuestions.length}
        onOpenCheckIn={() => setIsCheckInOpen(true)}
        shoppingCount={shoppingList.filter(i => !i.checked).length}
      />

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'pantry' && (
          <PantryList
            items={items}
            onAddItem={() => setIsAddOpen(true)}
            onScanExpiry={() => setIsScanExpiryOpen(true)}
            onScanReceipt={() => setIsScanReceiptOpen(true)}
            onUpdateItem={handleUpdateItem}
            onDeleteItem={handleDeleteItem}
            onOpenCheckIn={() => setIsCheckInOpen(true)}
          />
        )}

        {activeTab === 'recipes' && (
          <RecipeRecommender
            pantryItems={items}
            onAddMissingToShoppingList={handleAddMissingToShoppingList}
            onAddToMealPlan={(recipe: Recipe) => {
              // Add to today's dinner
              if (mealPlan.length > 0) {
                const updated = [...mealPlan];
                updated[0] = { ...updated[0], dinner: recipe };
                handleUpdateMealPlan(updated);
                setActiveTab('planner');
              }
            }}
          />
        )}

        {activeTab === 'planner' && (
          <MealScheduler
            mealPlan={mealPlan}
            pantryItems={items}
            onUpdateMealPlan={handleUpdateMealPlan}
            onAddMissingToShoppingList={handleAddMissingToShoppingList}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingListModal
            shoppingList={shoppingList}
            onUpdateList={handleUpdateShoppingList}
            onBulkAddToPantry={handleBulkAddItems}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-oat-200 py-6 bg-white/50 text-center text-xs text-stone-400 font-sans">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Larder • Smart Kitchen Pantry & Household Zero-Waste App</span>
          <span className="font-mono">Pantry Room: {roomCode}</span>
        </div>
      </footer>

      {/* Interactive Modals */}
      <AddItemModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSave={handleAddItem}
      />

      <ExpiryScannerModal
        isOpen={isScanExpiryOpen}
        onClose={() => setIsScanExpiryOpen(false)}
        onSaveItem={handleAddItem}
      />

      <ReceiptScannerModal
        isOpen={isScanReceiptOpen}
        onClose={() => setIsScanReceiptOpen(false)}
        onBulkAddItems={handleBulkAddItems}
      />

      <DailyCheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
        questions={checkInQuestions}
        onConfirmStillHave={handleCheckInStillHave}
        onConfirmUsedUp={handleCheckInUsedUp}
        onConfirmDiscarded={handleCheckInDiscarded}
      />

    </div>
  );
};
