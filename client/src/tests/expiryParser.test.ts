import { describe, it, expect } from 'vitest';
import { parseExpiryDateFromText, cleanOcrDigits } from '../utils/expiryParser';

describe('Expiry Date Parser Engine', () => {
  it('cleans OCR letter misreads into digits', () => {
    expect(cleanOcrDigits('2O26')).toBe('2026');
    expect(cleanOcrDigits('I4/O9')).toBe('14/09');
    expect(cleanOcrDigits('S5/B8')).toBe('55/88');
  });

  it('correctly parses standard explicit expiry dates', () => {
    const res1 = parseExpiryDateFromText('EXP: 18/09/2026 LOT: 482B');
    expect(res1.parsedDate).toBe('2026-09-18');
    expect(res1.type).toBe('explicit_expiry');

    const res2 = parseExpiryDateFromText('BEST BEFORE: 2026-11-20');
    expect(res2.parsedDate).toBe('2026-11-20');
    expect(res2.type).toBe('explicit_expiry');

    const res3 = parseExpiryDateFromText('USE BY 14 OCT 2026');
    expect(res3.parsedDate).toBe('2026-10-14');
    expect(res3.type).toBe('explicit_expiry');
  });

  it('handles OCR noise with letter O substituting for 0', () => {
    const res = parseExpiryDateFromText('EXP: 25/O9/2O26');
    expect(res.parsedDate).toBe('2026-09-25');
  });

  it('correctly prioritizes EXP over MFG when both dates are present', () => {
    const text = `
      ORGANIC OAT BEVERAGE
      LOT: L4092B
      MFG: 03/12/2026
      EXP: 25/09/2026
      KEEP REFRIGERATED
    `;
    const res = parseExpiryDateFromText(text);
    expect(res.parsedDate).toBe('2026-09-25');
    expect(res.detectedMfgDate).toBe('2026-12-03'); // Detected MFG
  });

  it('calculates relative expiration from manufacture date (Best before X months)', () => {
    const text = `
      WHOLE GRAIN QUINOA 16 OZ
      MFG DATE: 04/2026
      BEST BEFORE 6 MONTHS FROM MFG
      STORE IN A COOL DRY PLACE
    `;
    const res = parseExpiryDateFromText(text);
    expect(res.type).toBe('computed_from_mfg');
    expect(res.parsedDate).toBe('2026-10-30');
  });

  it('handles isolated dates without explicit prefix', () => {
    const res = parseExpiryDateFromText('LOT 928374\n14/11/2026\nPLANT #2');
    expect(res.parsedDate).toBe('2026-11-14');
    expect(res.type).toBe('isolated_date');
  });
});
