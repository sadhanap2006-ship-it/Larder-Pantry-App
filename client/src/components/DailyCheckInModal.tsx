import React, { useState } from 'react';
import { CheckCircle2, Trash2, Utensils, Clock, Sparkles, X, ChevronRight, ThumbsUp } from 'lucide-react';
import confetti from 'canvas-confetti';
import { DailyCheckInQuestion, PantryItem } from '../types';
import { addDaysToDate } from '../utils/receiptParser';

interface DailyCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: DailyCheckInQuestion[];
  onConfirmStillHave: (item: PantryItem, extendDays?: number) => void;
  onConfirmUsedUp: (item: PantryItem) => void;
  onConfirmDiscarded: (item: PantryItem) => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({
  isOpen,
  onClose,
  questions,
  onConfirmStillHave,
  onConfirmUsedUp,
  onConfirmDiscarded,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [usedCount, setUsedCount] = useState(0);

  if (!isOpen) return null;

  const currentQ = questions[currentIndex];

  const triggerConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#22c55e', '#15803d', '#f59e0b', '#3b82f6'],
    });
  };

  const advance = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handleStillHave = (extendDays?: number) => {
    if (!currentQ) return;
    onConfirmStillHave(currentQ.item, extendDays);
    advance();
  };

  const handleUsedUp = () => {
    if (!currentQ) return;
    setUsedCount(prev => prev + 1);
    triggerConfetti();
    onConfirmUsedUp(currentQ.item);
    advance();
  };

  const handleDiscarded = () => {
    if (!currentQ) return;
    onConfirmDiscarded(currentQ.item);
    advance();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-oat-200 relative overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-stone-400 hover:text-stone-700 p-1.5 rounded-full hover:bg-stone-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-2 text-amber-700 mb-2">
          <Sparkles className="w-4 h-4" />
          <span className="text-xs font-bold uppercase tracking-wider">Quick Micro-Audit</span>
        </div>

        {!isCompleted && currentQ ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-2xl font-bold text-stone-900">
                Daily Check-In
              </h3>
              <span className="text-xs font-semibold px-2.5 py-1 bg-oat-100 text-stone-600 rounded-full border border-oat-200">
                Item {currentIndex + 1} of {questions.length}
              </span>
            </div>

            <p className="text-sm text-stone-500 mb-6 font-sans">
              A quick 5-second check to keep the household pantry synchronized without manual logging chores.
            </p>

            {/* Target Item Card */}
            <div className="bg-[#FAF8F5] border border-oat-300 rounded-2xl p-5 mb-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-forest-800 bg-forest-100 px-2 py-0.5 rounded-md">
                    {currentQ.item.category} • {currentQ.item.location.toUpperCase()}
                  </span>
                  <h4 className="font-display text-xl font-bold text-stone-900 mt-2">
                    {currentQ.item.name}
                  </h4>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Quantity: {currentQ.item.quantity} {currentQ.item.unit}
                  </p>
                </div>

                <div className={`px-3 py-1.5 rounded-xl text-xs font-bold text-right ${
                  currentQ.daysLeft <= 0 
                    ? 'bg-red-100 text-red-800 border border-red-200' 
                    : currentQ.daysLeft <= 2 
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  <div className="text-[10px] uppercase font-bold text-stone-500">Status</div>
                  {currentQ.daysLeft < 0 ? `Expired ${Math.abs(currentQ.daysLeft)}d ago` :
                   currentQ.daysLeft === 0 ? 'Expires Today!' :
                   currentQ.daysLeft === 1 ? 'Expires Tomorrow' :
                   `${currentQ.daysLeft} days left`}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-oat-200 text-sm font-medium text-stone-800">
                👉 {currentQ.question}
              </div>
            </div>

            {/* Three Micro-Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => handleStillHave()}
                className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 font-semibold text-sm transition group"
              >
                <ThumbsUp className="w-5 h-5 text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
                <span>Still have it</span>
                <span className="text-[10px] text-emerald-700 font-normal">Keep in pantry</span>
              </button>

              <button
                onClick={handleUsedUp}
                className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-forest-300 bg-forest-50/70 hover:bg-forest-100 text-forest-900 font-semibold text-sm transition group"
              >
                <Utensils className="w-5 h-5 text-forest-600 mb-1 group-hover:scale-110 transition-transform" />
                <span>Used it up!</span>
                <span className="text-[10px] text-forest-700 font-normal">Celebrate no waste 🎉</span>
              </button>

              <button
                onClick={handleDiscarded}
                className="flex flex-col items-center justify-center p-3.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 font-semibold text-sm transition group"
              >
                <Trash2 className="w-5 h-5 text-stone-400 mb-1 group-hover:text-red-500 transition-colors" />
                <span>Spoiled</span>
                <span className="text-[10px] text-stone-500 font-normal">Remove item</span>
              </button>
            </div>

            {/* Quick Extension Option */}
            <div className="mt-4 text-center">
              <button
                onClick={() => handleStillHave(3)}
                className="text-xs text-stone-500 hover:text-stone-800 font-medium underline underline-offset-2 transition"
              >
                Still looks super fresh? Extend expiry by +3 days
              </button>
            </div>
          </div>
        ) : (
          /* Finished State */
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-forest-100 text-forest-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="font-display text-2xl font-bold text-stone-900 mb-2">
              All Checked In!
            </h3>
            <p className="text-sm text-stone-600 max-w-sm mx-auto mb-6">
              Your pantry is accurate and synced with your household.
              {usedCount > 0 && ` Great job saving ${usedCount} item${usedCount > 1 ? 's' : ''} from going to waste!`}
            </p>
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-forest-800 text-white font-semibold rounded-xl hover:bg-forest-900 transition shadow-md shadow-forest-900/10"
            >
              Back to Pantry
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
