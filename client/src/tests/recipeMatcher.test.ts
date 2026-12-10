import { describe, it, expect } from 'vitest';
import { matchAndRankRecipes } from '../utils/recipeMatcher';
import { PantryItem } from '../types';

describe('Expiry-Priority Recipe Recommender', () => {
  const refDate = new Date('2026-09-14T00:00:00Z');

  it('ranks recipes with items expiring tomorrow higher than recipes with stable pantry staples', () => {
    // Scenario:
    // User has Baby Spinach expiring tomorrow (2026-09-15)
    // User has Penne Pasta expiring in 1 year (2027-09-14)
    // User has Chicken Breasts expiring in 10 days (2026-09-24)
    const pantry: PantryItem[] = [
      {
        id: '1',
        name: 'Baby Spinach',
        category: 'Produce',
        location: 'fridge',
        quantity: 1,
        unit: 'box',
        expiryDate: '2026-09-15', // 1 day left!
        addedDate: '2026-09-10',
      },
      {
        id: '2',
        name: 'Penne Rigate',
        category: 'Pantry',
        location: 'pantry',
        quantity: 1,
        unit: 'box',
        expiryDate: '2027-09-14',
        addedDate: '2026-09-10',
      },
      {
        id: '3',
        name: 'Heavy Cream',
        category: 'Dairy',
        location: 'fridge',
        quantity: 1,
        unit: 'carton',
        expiryDate: '2026-09-16', // 2 days left!
        addedDate: '2026-09-10',
      },
      {
        id: '4',
        name: 'Jasmine Rice',
        category: 'Pantry',
        location: 'pantry',
        quantity: 1,
        unit: 'bag',
        expiryDate: '2027-09-14',
        addedDate: '2026-09-10',
      },
      {
        id: '5',
        name: 'Chicken Breasts',
        category: 'Meat & Seafood',
        location: 'fridge',
        quantity: 1,
        unit: 'pack',
        expiryDate: '2026-09-24', // 10 days left
        addedDate: '2026-09-10',
      }
    ];

    const results = matchAndRankRecipes(pantry, [], { dietaryTags: [], referenceDate: refDate });

    expect(results.length).toBeGreaterThan(0);
    // Creamy Spinach & Garlic Penne uses both Baby Spinach (1 day left) and Heavy Cream (2 days left)
    // It should rank first due to imminent waste prevention!
    expect(results[0].recipe.title).toBe('Creamy Spinach & Garlic Penne');
    expect(results[0].expiryUrgencyScore).toBeGreaterThan(50);
  });

  it('filters recipes by dietary tags (e.g. vegan)', () => {
    const pantry: PantryItem[] = [
      {
        id: '1',
        name: 'Canned Chickpeas',
        category: 'Canned Goods',
        location: 'pantry',
        quantity: 2,
        unit: 'can',
        expiryDate: '2027-01-01',
        addedDate: '2026-09-10',
      },
      {
        id: '2',
        name: 'Avocado',
        category: 'Produce',
        location: 'pantry',
        quantity: 2,
        unit: 'items',
        expiryDate: '2026-09-16',
        addedDate: '2026-09-10',
      }
    ];

    const results = matchAndRankRecipes(pantry, [], { dietaryTags: ['vegan'], referenceDate: refDate });
    expect(results.length).toBeGreaterThan(0);
    expect(results.every(r => r.recipe.dietaryTags.includes('vegan'))).toBe(true);
  });
});
