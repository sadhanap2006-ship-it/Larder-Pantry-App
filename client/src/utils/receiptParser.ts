import { GROCERY_DICTIONARY } from '../data/groceryDictionary';
import { GroceryProduct, PantryItem, StorageLocation } from '../types';

export interface ParsedReceiptLine {
  id: string;
  rawLine: string;
  detectedName: string;
  matchedProduct: GroceryProduct | null;
  category: string;
  location: StorageLocation;
  quantity: number;
  unit: string;
  estimatedShelfLifeDays: number;
  calculatedExpiryDate: string; // YYYY-MM-DD
  confidence: number;
  price?: number;
  selected: boolean;
}

// Common receipt noise keywords to ignore
const RECEIPT_NOISE_KEYWORDS = [
  'subtotal', 'sub-total', 'total', 'tax', 'sales tax', 'balance', 'cash', 'tender',
  'visa', 'mastercard', 'amex', 'discover', 'debit', 'credit', 'card', 'change',
  'approved', 'auth', 'terminal', 'register', 'cashier', 'store #', 'phone',
  'welcome', 'thank you', 'returns', 'customer copy', 'merchant copy',
  'order #', 'invoice', 'receipt', 'date', 'time', 'barcode', 'member id'
];

/**
 * Calculates standard Levenshtein distance between two strings
 */
export function levenshteinDistance(s1: string, s2: string): number {
  const a = s1.toLowerCase();
  const b = s2.toLowerCase();
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Calculates a 0.0 to 1.0 similarity score combining token intersection and Levenshtein similarity
 */
export function calculateFuzzyScore(rawTerm: string, targetTerm: string): number {
  const s1 = rawTerm.toLowerCase().trim();
  const s2 = targetTerm.toLowerCase().trim();

  if (s1 === s2) return 1.0;
  if (s1.includes(s2) || s2.includes(s1)) return 0.88;

  // Token overlap
  const tokens1 = s1.split(/[\s,.-]+/).filter(t => t.length > 1);
  const tokens2 = s2.split(/[\s,.-]+/).filter(t => t.length > 1);

  let matchingTokens = 0;
  for (const t1 of tokens1) {
    for (const t2 of tokens2) {
      if (t1 === t2 || (t1.length >= 3 && t2.startsWith(t1)) || (t2.length >= 3 && t1.startsWith(t2))) {
        matchingTokens++;
        break;
      }
    }
  }

  const tokenOverlapScore = tokens1.length > 0 ? (matchingTokens / Math.max(tokens1.length, tokens2.length)) : 0;

  // Normalized Levenshtein
  const maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 0;
  const dist = levenshteinDistance(s1, s2);
  const levScore = 1 - (dist / maxLen);

  return Math.max(tokenOverlapScore * 0.9, levScore);
}

/**
 * Matches a raw receipt item label against the 200+ grocery dictionary
 */
export function matchReceiptItemToGrocery(rawName: string): { product: GroceryProduct | null; confidence: number } {
  const cleaned = rawName
    .replace(/^\d+\s+/, '') // remove leading quantity numbers like '1 ' or '2 '
    .replace(/\b(organic|org|fresh|usda|natural)\b/gi, '') // isolate core noun
    .trim();

  let bestMatch: GroceryProduct | null = null;
  let highestScore = 0;

  for (const product of GROCERY_DICTIONARY) {
    // Test canonical name
    const nameScore = calculateFuzzyScore(cleaned, product.name);
    if (nameScore > highestScore) {
      highestScore = nameScore;
      bestMatch = product;
    }

    // Test each alias
    for (const alias of product.aliases) {
      const aliasScore = calculateFuzzyScore(cleaned, alias);
      if (aliasScore > highestScore) {
        highestScore = aliasScore;
        bestMatch = product;
      }
    }
  }

  if (highestScore >= 0.52 && bestMatch) {
    return { product: bestMatch, confidence: Math.min(0.99, highestScore) };
  }

  return { product: null, confidence: 0 };
}

/**
 * Extracts a price from the end of a line (e.g., "$4.99", "3.49 F", "2.99 T")
 */
function extractPrice(line: string): number | undefined {
  const priceRegex = /\$?(\d+\.\d{2})(?:\s*[TFtf])?$/;
  const match = line.match(priceRegex);
  if (match) {
    return parseFloat(match[1]);
  }
  return undefined;
}

/**
 * Cleans a line of prices, tax flags, weight modifiers to yield the raw product description
 */
function extractItemNameFromLine(line: string): string {
  return line
    .replace(/\$?(\d+\.\d{2})(?:\s*[TFtf])?$/, '') // Strip price
    .replace(/@\s*\$?\d+\.\d{2}.*$/, '')          // Strip @ unit prices
    .replace(/#\d+/g, '')                          // Strip store/item hashes
    .replace(/^[0-9\s*.\-_]{1,5}/, '')             // Strip leading bullets/indexes
    .trim();
}

/**
 * Adds N days to a base date (defaults to today) and outputs YYYY-MM-DD
 */
export function addDaysToDate(days: number, baseDate: Date = new Date()): string {
  const target = new Date(baseDate.getTime());
  target.setDate(target.getDate() + days);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Main Receipt Parser: processes raw OCR text into structured grocery items
 */
export function parseReceiptText(ocrText: string): ParsedReceiptLine[] {
  if (!ocrText || !ocrText.trim()) return [];

  const rawLines = ocrText
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line.length > 2);

  const results: ParsedReceiptLine[] = [];
  let index = 0;

  for (const line of rawLines) {
    const lowerLine = line.toLowerCase();

    // 1. Skip obvious non-item noise lines
    const isNoise = RECEIPT_NOISE_KEYWORDS.some(kw => lowerLine.includes(kw));
    if (isNoise) continue;

    // 2. Skip lines that are purely numbers or dates (e.g. "09/14/2026 14:23:01")
    if (/^[\d/:\s\-.*#]+$/.test(line)) continue;

    const price = extractPrice(line);
    const rawItemName = extractItemNameFromLine(line);

    // If cleaned line is too short, skip
    if (rawItemName.length < 2) continue;

    // 3. Match against product dictionary
    const { product, confidence } = matchReceiptItemToGrocery(rawItemName);

    // If no dictionary match but the line had a price, keep it as an unclassified item
    if (!product && price === undefined && confidence < 0.4) {
      continue;
    }

    const defaultShelfLife = product ? product.defaultShelfLifeDays : 7;
    const category = product ? product.category : 'Groceries';
    const location = product ? product.defaultLocation : 'pantry';
    const unit = product ? product.unit : 'items';
    const displayName = product ? product.name : rawItemName;

    results.push({
      id: `rcpt-${Date.now()}-${++index}`,
      rawLine: line,
      detectedName: displayName,
      matchedProduct: product,
      category,
      location,
      quantity: 1,
      unit,
      estimatedShelfLifeDays: defaultShelfLife,
      calculatedExpiryDate: addDaysToDate(defaultShelfLife),
      confidence,
      price,
      selected: true,
    });
  }

  return results;
}

/**
 * Converts parsed receipt lines into formal PantryItems
 */
export function convertReceiptLinesToPantryItems(lines: ParsedReceiptLine[]): PantryItem[] {
  const today = new Date().toISOString().split('T')[0];

  return lines
    .filter(l => l.selected)
    .map(l => ({
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: l.detectedName,
      category: l.category,
      location: l.location,
      quantity: l.quantity,
      unit: l.unit,
      expiryDate: l.calculatedExpiryDate,
      addedDate: today,
      confidenceScore: l.confidence,
    }));
}
