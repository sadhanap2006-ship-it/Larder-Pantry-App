import { DailyCheckInQuestion, PantryItem } from '../types';
import { getDaysUntil } from './recipeMatcher';

/**
 * Generates low-friction micro-audit questions for the day
 * Keeps questions bounded (1-3 questions) so it takes < 10 seconds to complete
 */
export function generateDailyCheckInQuestions(
  items: PantryItem[],
  maxQuestions: number = 3,
  referenceDate: Date = new Date()
): DailyCheckInQuestion[] {
  const todayStr = referenceDate.toISOString().split('T')[0];

  // Filter items that need confirmation:
  // 1. Expiring soon (within 2 days or already expired)
  // 2. High perishables added > 4 days ago without recent check
  const candidates: { item: PantryItem; priority: number; daysLeft: number; reason: DailyCheckInQuestion['reason'] }[] = [];

  for (const item of items) {
    if (item.quantity <= 0) continue;
    // Skip if already verified today
    if (item.lastCheckedDate === todayStr) continue;

    const daysLeft = getDaysUntil(item.expiryDate, referenceDate);

    if (daysLeft < 0) {
      candidates.push({
        item,
        priority: 100,
        daysLeft,
        reason: 'expiring_soon',
      });
    } else if (daysLeft <= 2) {
      candidates.push({
        item,
        priority: 80 - daysLeft * 10,
        daysLeft,
        reason: 'expiring_soon',
      });
    } else if (daysLeft <= 4 && (item.category === 'Dairy' || item.category === 'Produce' || item.category === 'Meat & Seafood')) {
      candidates.push({
        item,
        priority: 40,
        daysLeft,
        reason: 'shelf_life_reached',
      });
    }
  }

  // Sort by highest priority
  candidates.sort((a, b) => b.priority - a.priority);

  return candidates.slice(0, maxQuestions).map((c, i) => {
    let questionText = `Do you still have ${c.item.name}?`;
    if (c.daysLeft < 0) {
      questionText = `Did you use or finish the ${c.item.name}? (It reached its best-by date)`;
    } else if (c.daysLeft === 0) {
      questionText = `Still have the ${c.item.name}? It expires today!`;
    } else if (c.daysLeft === 1) {
      questionText = `Still got ${c.item.name}? Expires tomorrow.`;
    } else {
      questionText = `Still have ${c.item.name} in the ${c.item.location}?`;
    }

    return {
      id: `chk-${c.item.id}-${i}`,
      item: c.item,
      question: questionText,
      reason: c.reason,
      daysLeft: c.daysLeft,
    };
  });
}
