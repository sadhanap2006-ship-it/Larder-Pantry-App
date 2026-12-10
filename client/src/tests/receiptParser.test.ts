import { describe, it, expect } from 'vitest';
import { parseReceiptText, matchReceiptItemToGrocery } from '../utils/receiptParser';

describe('Receipt Parser & Fuzzy Matcher', () => {
  it('matches abbreviated grocery line items to canonical products', () => {
    const match1 = matchReceiptItemToGrocery('ORG BABY SPNCH');
    expect(match1.product).not.toBeNull();
    expect(match1.product?.name).toBe('Baby Spinach');
    expect(match1.product?.category).toBe('Produce');

    const match2 = matchReceiptItemToGrocery('WHL MILK 1GAL');
    expect(match2.product).not.toBeNull();
    expect(match2.product?.name).toBe('Whole Milk');
    expect(match2.product?.defaultShelfLifeDays).toBe(7);

    const match3 = matchReceiptItemToGrocery('CHKN BRST BNLSS');
    expect(match3.product).not.toBeNull();
    expect(match3.product?.name).toBe('Chicken Breasts');
  });

  it('parses full receipt OCR text, filtering headers and noise while extracting items', () => {
    const rawReceipt = `
      GREEN HARVEST MARKET #042
      1084 MARKET STREET
      09/14/2026 14:32 CASHIER: ALEX
      --------------------------------
      ORG BABY SPNCH      $2.99 T
      WHL MILK 1GAL       $4.29
      CHKN BRST BNLSS     $8.49
      KRAFT CHDR SHRED    $3.49
      --------------------------------
      SUBTOTAL           $19.26
      TAX 8.25%           $1.59
      TOTAL              $20.85
      VISA CARD ************4921
      AUTH: 884102
      THANK YOU FOR SHOPPING WITH US
    `;

    const items = parseReceiptText(rawReceipt);
    expect(items.length).toBe(4);

    const names = items.map(i => i.detectedName);
    expect(names).toContain('Baby Spinach');
    expect(names).toContain('Whole Milk');
    expect(names).toContain('Chicken Breasts');
    expect(names).toContain('Cheddar Cheese');

    // Prices should be extracted correctly
    const spinach = items.find(i => i.detectedName === 'Baby Spinach');
    expect(spinach?.price).toBe(2.99);

    const milk = items.find(i => i.detectedName === 'Whole Milk');
    expect(milk?.price).toBe(4.29);
  });
});
