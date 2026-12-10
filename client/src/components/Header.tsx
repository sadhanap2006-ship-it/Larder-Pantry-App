import React, { useState } from 'react';
import { 
  Sparkles, 
  Share2, 
  Check, 
  RefreshCw, 
  Wifi, 
  WifiOff, 
  Calendar, 
  ShoppingCart, 
  ChefHat, 
  Layers,
  AlertTriangle,
  ClipboardCheck,
  CheckCircle2
} from 'lucide-react';
import { ConnectionStatus } from '../utils/syncClient';

interface HeaderProps {
  roomCode: string;
  onSwitchRoom: (newCode: string) => void;
  connectionStatus: ConnectionStatus;
  activeTab: 'pantry' | 'recipes' | 'planner' | 'shopping';
  onSelectTab: (tab: 'pantry' | 'recipes' | 'planner' | 'shopping') => void;
  expiringItemCount: number;
  pendingCheckInCount: number;
  onOpenCheckIn: () => void;
  shoppingCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  roomCode,
  onSwitchRoom,
  connectionStatus,
  activeTab,
  onSelectTab,
  expiringItemCount,
  pendingCheckInCount,
  onOpenCheckIn,
  shoppingCount,
}) => {
  const [copied, setCopied] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [inputCode, setInputCode] = useState(roomCode);

  const handleCopy = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCode.trim()) {
      onSwitchRoom(inputCode.trim());
      setShowRoomModal(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-oat-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          
          {/* Brand Logo & Tagline */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-forest-800 to-forest-600 flex items-center justify-center text-white shadow-md shadow-forest-900/10">
              <span className="font-display font-bold text-xl sm:text-2xl">L</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
                  Larder
                </span>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-forest-100 text-forest-800 border border-forest-200">
                  Smart Kitchen
                </span>
              </div>
              <p className="hidden sm:block text-xs text-stone-500 tracking-normal font-sans">
                Know what you have, use what expires first.
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs for Desktop */}
          <nav className="hidden lg:flex items-center space-x-1 bg-oat-100 p-1 rounded-xl border border-oat-200 shadow-inner">
            <button
              onClick={() => onSelectTab('pantry')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'pantry'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Digital Pantry</span>
              {expiringItemCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 text-xs font-bold rounded-full bg-terracotta-500 text-white animate-pulse">
                  {expiringItemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('recipes')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'recipes'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              <ChefHat className="w-4 h-4" />
              <span>AI Recipes</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            </button>

            <button
              onClick={() => onSelectTab('planner')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'planner'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Meal Plan</span>
            </button>

            <button
              onClick={() => onSelectTab('shopping')}
              className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'shopping'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white/50'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Shopping List</span>
              {shoppingCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 text-xs font-semibold rounded-full bg-stone-200 text-stone-700">
                  {shoppingCount}
                </span>
              )}
            </button>
          </nav>

          {/* Right Actions: Daily Check-in & Household Room Code Pill */}
          <div className="flex items-center space-x-2.5">
            {/* Quick Micro Daily Check-In button */}
            <button
              onClick={onOpenCheckIn}
              className={`relative flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all shadow-sm ${
                pendingCheckInCount > 0 
                  ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                  : 'bg-white text-stone-700 border border-oat-200 hover:bg-oat-50'
              }`}
              title="Daily Pantry Micro-Audit"
            >
              <ClipboardCheck className="w-4 h-4 text-amber-700" />
              <span className="hidden sm:inline">Daily Check-In</span>
              {pendingCheckInCount > 0 && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
              )}
            </button>

            {/* Household Join Code Pill */}
            <div className="flex items-center bg-white border border-oat-200 rounded-lg p-1 shadow-sm">
              <button
                onClick={() => {
                  setInputCode(roomCode);
                  setShowRoomModal(true);
                }}
                className="flex items-center space-x-1.5 px-2.5 py-1 text-xs sm:text-sm font-semibold text-forest-950 hover:text-forest-700 transition"
                title="Household Room Code (Click to change or join another pantry)"
              >
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-600">Room</span>
                <span className="font-mono bg-forest-50 text-forest-800 px-1.5 py-0.5 rounded border border-forest-200">
                  {roomCode}
                </span>
              </button>

              <button
                onClick={handleCopy}
                className="p-1.5 text-stone-600 hover:text-forest-700 rounded-md hover:bg-oat-50 transition"
                title="Copy Join Code to invite household members"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              </button>

              <div 
                className="pl-1 pr-1.5 flex items-center" 
                title={`Sync status: ${connectionStatus}`}
              >
                {connectionStatus === 'connected' ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                ) : connectionStatus === 'connecting' ? (
                  <RefreshCw className="w-3 h-3 text-amber-500 animate-spin" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-stone-400" />
                )}
              </div>
            </div>
          </div>

        </div>

        {/* Mobile Navigation Tabs Row */}
        <div className="flex lg:hidden overflow-x-auto py-2 space-x-1 scrollbar-none border-t border-oat-200">
          <button
            onClick={() => onSelectTab('pantry')}
            className={`flex-shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'pantry' ? 'bg-forest-800 text-white' : 'bg-white text-stone-700 border border-oat-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Pantry</span>
            {expiringItemCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-terracotta-500 text-white">
                {expiringItemCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectTab('recipes')}
            className={`flex-shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'recipes' ? 'bg-forest-800 text-white' : 'bg-white text-stone-700 border border-oat-200'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5" />
            <span>AI Recipes</span>
          </button>

          <button
            onClick={() => onSelectTab('planner')}
            className={`flex-shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'planner' ? 'bg-forest-800 text-white' : 'bg-white text-stone-700 border border-oat-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Meal Plan</span>
          </button>

          <button
            onClick={() => onSelectTab('shopping')}
            className={`flex-shrink-0 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'shopping' ? 'bg-forest-800 text-white' : 'bg-white text-stone-700 border border-oat-200'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Shopping</span>
            {shoppingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-stone-200 text-stone-700">
                {shoppingCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Switch / Join Household Modal */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-oat-200">
            <h3 className="font-display text-xl font-bold text-stone-900 mb-1">
              Household Pantry Code
            </h3>
            <p className="text-sm text-stone-600 mb-4">
              Enter any 4–8 character code to share a real-time pantry with housemates, family, or roommates — no passwords required.
            </p>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1">
                  Pantry Room Code
                </label>
                <input
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                  placeholder="e.g. PEACH-42"
                  className="w-full uppercase font-mono text-center text-xl font-bold tracking-widest px-4 py-3 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-forest-600"
                  maxLength={12}
                  required
                />
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRoomModal(false)}
                  className="flex-1 py-2.5 text-sm font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-forest-700 hover:bg-forest-800 rounded-xl transition shadow-md shadow-forest-900/10"
                >
                  Join Pantry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
