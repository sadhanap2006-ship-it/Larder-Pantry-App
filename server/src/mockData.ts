export interface ServerPantryItem {
  id: string;
  name: string;
  category: string;
  location: 'fridge' | 'freezer' | 'pantry' | 'spices';
  quantity: number;
  unit: string;
  expiryDate: string; // YYYY-MM-DD
  addedDate: string;  // YYYY-MM-DD
  confidenceScore?: number;
  lastCheckedDate?: string;
  notes?: string;
}

export interface ServerShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
  addedFromRecipe?: string;
}

export interface ServerMealPlanDay {
  date: string;
  dayName: string;
  breakfast?: any;
  lunch?: any;
  dinner?: any;
}

export interface ServerHouseholdRoom {
  code: string;
  name: string;
  items: ServerPantryItem[];
  shoppingList: ServerShoppingItem[];
  mealPlan: ServerMealPlanDay[];
  lastUpdated: string;
}

// Helpers to compute dates relative to today
export function getRelativeDateString(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

export function createDefaultRoom(code: string): ServerHouseholdRoom {
  const today = getRelativeDateString(0);

  const defaultItems: ServerPantryItem[] = [
    {
      id: 'item-1',
      name: 'Baby Spinach',
      category: 'Produce',
      location: 'fridge',
      quantity: 1,
      unit: 'box',
      expiryDate: getRelativeDateString(1), // Expires tomorrow!
      addedDate: getRelativeDateString(-4),
      notes: 'Organic pre-washed',
    },
    {
      id: 'item-2',
      name: 'Whole Milk',
      category: 'Dairy',
      location: 'fridge',
      quantity: 1,
      unit: 'gal',
      expiryDate: getRelativeDateString(2), // Expires in 2 days!
      addedDate: getRelativeDateString(-5),
    },
    {
      id: 'item-3',
      name: 'Greek Yogurt',
      category: 'Dairy',
      location: 'fridge',
      quantity: 2,
      unit: 'tub',
      expiryDate: getRelativeDateString(4),
      addedDate: getRelativeDateString(-2),
    },
    {
      id: 'item-4',
      name: 'Chicken Breasts',
      category: 'Meat & Seafood',
      location: 'fridge',
      quantity: 2,
      unit: 'pack',
      expiryDate: getRelativeDateString(3),
      addedDate: getRelativeDateString(-1),
      notes: 'Boneless & skinless',
    },
    {
      id: 'item-5',
      name: 'Broccoli Crowns',
      category: 'Produce',
      location: 'fridge',
      quantity: 2,
      unit: 'heads',
      expiryDate: getRelativeDateString(4),
      addedDate: getRelativeDateString(-2),
    },
    {
      id: 'item-6',
      name: 'Cheddar Cheese',
      category: 'Dairy',
      location: 'fridge',
      quantity: 1,
      unit: 'block',
      expiryDate: getRelativeDateString(18),
      addedDate: getRelativeDateString(-7),
    },
    {
      id: 'item-7',
      name: 'Large Eggs',
      category: 'Dairy',
      location: 'fridge',
      quantity: 10,
      unit: 'items',
      expiryDate: getRelativeDateString(14),
      addedDate: getRelativeDateString(-3),
    },
    {
      id: 'item-8',
      name: 'Atlantic Salmon Fillet',
      category: 'Meat & Seafood',
      location: 'freezer',
      quantity: 2,
      unit: 'fillets',
      expiryDate: getRelativeDateString(60),
      addedDate: getRelativeDateString(-10),
    },
    {
      id: 'item-9',
      name: 'Frozen Mixed Berries',
      category: 'Frozen',
      location: 'freezer',
      quantity: 1,
      unit: 'bag',
      expiryDate: getRelativeDateString(120),
      addedDate: getRelativeDateString(-20),
    },
    {
      id: 'item-10',
      name: 'Jasmine Rice',
      category: 'Pantry',
      location: 'pantry',
      quantity: 1,
      unit: 'bag',
      expiryDate: getRelativeDateString(300),
      addedDate: getRelativeDateString(-30),
    },
    {
      id: 'item-11',
      name: 'Penne Rigate',
      category: 'Pantry',
      location: 'pantry',
      quantity: 2,
      unit: 'box',
      expiryDate: getRelativeDateString(280),
      addedDate: getRelativeDateString(-15),
    },
    {
      id: 'item-12',
      name: 'Canned Black Beans',
      category: 'Canned Goods',
      location: 'pantry',
      quantity: 3,
      unit: 'can',
      expiryDate: getRelativeDateString(400),
      addedDate: getRelativeDateString(-20),
    },
    {
      id: 'item-13',
      name: 'Avocado',
      category: 'Produce',
      location: 'pantry',
      quantity: 3,
      unit: 'items',
      expiryDate: getRelativeDateString(2),
      addedDate: getRelativeDateString(-2),
    },
    {
      id: 'item-14',
      name: 'Extra Virgin Olive Oil',
      category: 'Pantry',
      location: 'pantry',
      quantity: 1,
      unit: 'bottle',
      expiryDate: getRelativeDateString(200),
      addedDate: getRelativeDateString(-40),
    }
  ];

  const defaultShopping: ServerShoppingItem[] = [
    { id: 'shop-1', name: 'Garlic bulbs', quantity: '1 head', category: 'Produce', checked: false },
    { id: 'shop-2', name: 'Sourdough bread', quantity: '1 loaf', category: 'Bakery', checked: true },
    { id: 'shop-3', name: 'Lemons', quantity: '3 items', category: 'Produce', checked: false },
  ];

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const defaultMealPlan: ServerMealPlanDay[] = dayNames.map((name, i) => ({
    date: getRelativeDateString(i),
    dayName: name,
  }));

  return {
    code: code.toUpperCase(),
    name: 'Home Pantry',
    items: defaultItems,
    shoppingList: defaultShopping,
    mealPlan: defaultMealPlan,
    lastUpdated: new Date().toISOString(),
  };
}
