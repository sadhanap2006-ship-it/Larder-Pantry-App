export interface ExpiryParseResult {
  rawText: string;
  parsedDate: string | null; // ISO format YYYY-MM-DD
  confidence: number;        // 0 to 1
  type: 'explicit_expiry' | 'computed_from_mfg' | 'isolated_date' | 'not_found';
  details: string;
  detectedMfgDate?: string;
}

const MONTH_NAMES: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

/**
 * Normalizes common OCR misreads in date-like fragments
 * E.g., 'O' -> '0', 'I'/'l'/'|' -> '1', 'S' -> '5', 'B' -> '8'
 */
export function cleanOcrDigits(str: string): string {
  return str
    .replace(/[Oo]/g, '0')
    .replace(/[Il|!]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/[Bb]/g, '8')
    .replace(/[Zz]/g, '2');
}

/**
 * Pads month or day number to 2 digits
 */
function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Normalizes 2-digit years to 4-digit years (assuming 2000-2099)
 */
function normalizeYear(y: number): number {
  if (y < 50) return 2000 + y;
  if (y < 100) return 1900 + y;
  return y;
}

/**
 * Validates whether YYYY-MM-DD represents a plausible calendar date
 */
export function isValidDate(year: number, month: number, day: number): boolean {
  if (year < 2000 || year > 2060) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return (
    dateObj.getUTCFullYear() === year &&
    dateObj.getUTCMonth() === month - 1 &&
    dateObj.getUTCDate() === day
  );
}

/**
 * Parses individual date patterns from a candidate substring
 */
export function extractDateFromSegment(segment: string): { year: number; month: number; day: number; source: string } | null {
  const cleaned = segment.trim();

  // Pattern A: DD MMM YYYY or MMM DD YYYY (e.g., 14 SEP 2026, OCT 25 2025, 12-NOV-26)
  const monthWordRegex = /\b(\d{1,2})[-/.\s]+([a-zA-Z]{3,9})[-/.\s]+(\d{2,4})\b/i;
  const matchA = cleaned.match(monthWordRegex);
  if (matchA) {
    const p1 = matchA[1];
    const p2Month = matchA[2].toLowerCase();
    const p3Year = matchA[3];
    const monthNum = MONTH_NAMES[p2Month] || MONTH_NAMES[p2Month.substring(0, 3)];
    if (monthNum) {
      const day = parseInt(cleanOcrDigits(p1), 10);
      const year = normalizeYear(parseInt(cleanOcrDigits(p3Year), 10));
      if (isValidDate(year, monthNum, day)) {
        return { year, month: monthNum, day, source: matchA[0] };
      }
    }
  }

  // Pattern B: Month name first: SEP 14 2026 or OCTOBER 14, 2026
  const monthFirstRegex = /\b([a-zA-Z]{3,9})[-/.\s]+(\d{1,2})[,-/.\s]+(\d{2,4})\b/i;
  const matchB = cleaned.match(monthFirstRegex);
  if (matchB) {
    const p1Month = matchB[1].toLowerCase();
    const p2Day = matchB[2];
    const p3Year = matchB[3];
    const monthNum = MONTH_NAMES[p1Month] || MONTH_NAMES[p1Month.substring(0, 3)];
    if (monthNum) {
      const day = parseInt(cleanOcrDigits(p2Day), 10);
      const year = normalizeYear(parseInt(cleanOcrDigits(p3Year), 10));
      if (isValidDate(year, monthNum, day)) {
        return { year, month: monthNum, day, source: matchB[0] };
      }
    }
  }

  // Pattern C: Numeric format with separator: YYYY-MM-DD or YYYY/MM/DD
  const ymdRegex = /\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/;
  const matchC = cleaned.match(ymdRegex);
  if (matchC) {
    const year = parseInt(matchC[1], 10);
    const month = parseInt(matchC[2], 10);
    const day = parseInt(matchC[3], 10);
    if (isValidDate(year, month, day)) {
      return { year, month, day, source: matchC[0] };
    }
  }

  // Pattern D: Numeric DD/MM/YYYY or MM/DD/YYYY or DD/MM/YY
  // With OCR digit relaxation (e.g. 14/O9/2O26)
  const numericSlashRegex = /\b([0-9OIil|SBZ]{1,2})[-/.\s]+([0-9OIil|SBZ]{1,2})[-/.\s]+([0-9OIil|SBZ]{2,4})\b/;
  const matchD = cleaned.match(numericSlashRegex);
  if (matchD) {
    const num1 = parseInt(cleanOcrDigits(matchD[1]), 10);
    const num2 = parseInt(cleanOcrDigits(matchD[2]), 10);
    const rawYear = parseInt(cleanOcrDigits(matchD[3]), 10);
    const year = normalizeYear(rawYear);

    // If num1 > 12, num1 must be Day, num2 is Month (DD/MM/YYYY)
    if (num1 > 12 && num1 <= 31 && num2 >= 1 && num2 <= 12) {
      if (isValidDate(year, num2, num1)) {
        return { year, month: num2, day: num1, source: matchD[0] };
      }
    }
    // If num2 > 12, num1 is Month, num2 is Day (MM/DD/YYYY)
    else if (num2 > 12 && num2 <= 31 && num1 >= 1 && num1 <= 12) {
      if (isValidDate(year, num1, num2)) {
        return { year, month: num1, day: num2, source: matchD[0] };
      }
    }
    // Ambiguous (both <= 12): Default to standard DD/MM/YYYY (international food labeling standard)
    else if (num1 >= 1 && num1 <= 31 && num2 >= 1 && num2 <= 12) {
      if (isValidDate(year, num2, num1)) {
        return { year, month: num2, day: num1, source: matchD[0] };
      }
    }
  }

  // Pattern E: Month and Year only (e.g. 10/26, 05/2027, NOV 2026)
  const myWordRegex = /\b([a-zA-Z]{3,9})[-/.\s]+(\d{2,4})\b/i;
  const matchE = cleaned.match(myWordRegex);
  if (matchE) {
    const mStr = matchE[1].toLowerCase();
    const monthNum = MONTH_NAMES[mStr] || MONTH_NAMES[mStr.substring(0, 3)];
    if (monthNum) {
      const year = normalizeYear(parseInt(cleanOcrDigits(matchE[2]), 10));
      // End of that month as conservative expiry
      const lastDay = new Date(year, monthNum, 0).getDate();
      return { year, month: monthNum, day: lastDay, source: matchE[0] };
    }
  }

  const mySlashRegex = /\b(0?[1-9]|1[0-2])[-/.](20\d{2}|\d{2})\b/;
  const matchF = cleaned.match(mySlashRegex);
  if (matchF) {
    const month = parseInt(cleanOcrDigits(matchF[1]), 10);
    const year = normalizeYear(parseInt(cleanOcrDigits(matchF[2]), 10));
    const lastDay = new Date(year, month, 0).getDate();
    return { year, month, day: lastDay, source: matchF[0] };
  }

  return null;
}

/**
 * Main Date Parsing Engine
 * Intelligently analyzes OCR text from printed packaging:
 * 1. Checks for "best before X months/days from MFG" relative rules
 * 2. Differentiates MFG / PRD from EXP / BBD / USE BY
 * 3. Handles multiple dates printed on the same label
 * 4. Corrects OCR letter substitutions
 */
export function parseExpiryDateFromText(ocrText: string): ExpiryParseResult {
  if (!ocrText || !ocrText.trim()) {
    return {
      rawText: '',
      parsedDate: null,
      confidence: 0,
      type: 'not_found',
      details: 'No text provided for analysis.',
    };
  }

  const normalizedText = ocrText.replace(/\r?\n/g, '  ');

  // 1. Check for Relative Expiry Statement (e.g., "Best before 6 months from manufacture/mfg")
  const relativeMatch = normalizedText.match(
    /(?:best\s*before|use\s*within|exp(?:ires)?)\s*(?:approx\.?)?\s*(\d+)\s*(months?|days?|years?)\s*(?:from|after)?\s*(?:mfg|mfd|prod|prd|pkd|manufacture|pkg|date)/i
  );

  // Look for any manufacturing date in the text
  const mfgContextMatch = normalizedText.match(/(?:mfg|mfd|mfr|prod|prd|pkd|pkg|manufacture)[^a-zA-Z0-9]{0,5}(.{1,30})/i);
  let parsedMfgDate: { year: number; month: number; day: number } | null = null;

  if (mfgContextMatch) {
    parsedMfgDate = extractDateFromSegment(mfgContextMatch[1]);
  }

  // If we have relative rule + MFG date: compute expiry!
  if (relativeMatch) {
    const durationNum = parseInt(relativeMatch[1], 10);
    const unit = relativeMatch[2].toLowerCase();

    // If we didn't find MFG explicitly after the prefix, look anywhere in the text
    if (!parsedMfgDate) {
      parsedMfgDate = extractDateFromSegment(normalizedText);
    }

    if (parsedMfgDate) {
      const base = new Date(Date.UTC(parsedMfgDate.year, parsedMfgDate.month - 1, parsedMfgDate.day));
      if (unit.startsWith('month')) {
        base.setUTCMonth(base.getUTCMonth() + durationNum);
      } else if (unit.startsWith('day')) {
        base.setUTCDate(base.getUTCDate() + durationNum);
      } else if (unit.startsWith('year')) {
        base.setUTCFullYear(base.getUTCFullYear() + durationNum);
      }

      const iso = `${base.getUTCFullYear()}-${pad2(base.getUTCMonth() + 1)}-${pad2(base.getUTCDate())}`;
      const mfgIso = `${parsedMfgDate.year}-${pad2(parsedMfgDate.month)}-${pad2(parsedMfgDate.day)}`;

      return {
        rawText: ocrText,
        parsedDate: iso,
        confidence: 0.95,
        type: 'computed_from_mfg',
        detectedMfgDate: mfgIso,
        details: `Calculated ${durationNum} ${unit} from manufacturing date (${mfgIso}).`,
      };
    }
  }

  // 2. Explicit Expiry Patterns (EXP, BEST BEFORE, BB, USE BY, BBD, SELL BY)
  const expRegexes = [
    /(?:exp(?:iry)?(?:\s*date)?|best\s*before|use\s*by|best\s*by|bbd?|sell\s*by|consume\s*before)[^a-zA-Z0-9]{0,5}(.{1,25})/gi,
  ];

  for (const regex of expRegexes) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(normalizedText)) !== null) {
      const candidateSegment = match[1];
      const date = extractDateFromSegment(candidateSegment);
      if (date) {
        const iso = `${date.year}-${pad2(date.month)}-${pad2(date.day)}`;
        return {
          rawText: ocrText,
          parsedDate: iso,
          confidence: 0.96,
          type: 'explicit_expiry',
          detectedMfgDate: parsedMfgDate ? `${parsedMfgDate.year}-${pad2(parsedMfgDate.month)}-${pad2(parsedMfgDate.day)}` : undefined,
          details: `Found explicit expiry prefix "${match[0].slice(0, 15)}..." matching ${iso}`,
        };
      }
    }
  }

  // 3. Check for multiple dates where one is MFG and one is EXP
  // Split into lines or tokens
  const lines = ocrText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let bestExpiryCandidate: { year: number; month: number; day: number; score: number; line: string } | null = null;

  for (const line of lines) {
    const isMfgLine = /\b(mfg|mfd|prod|prd|pkd|manufactured|packaged)\b/i.test(line);
    const isExpLine = /\b(exp|bb|bbd|use\s*by|best\s*before|valid)\b/i.test(line);

    const extracted = extractDateFromSegment(line);
    if (extracted) {
      let score = 0.5;
      if (isExpLine) score = 0.95;
      else if (isMfgLine) {
        // This is a manufacturing date, not the expiry date!
        if (!parsedMfgDate) parsedMfgDate = extracted;
        continue;
      }

      if (!bestExpiryCandidate || score > bestExpiryCandidate.score) {
        bestExpiryCandidate = { ...extracted, score, line };
      }
    }
  }

  if (bestExpiryCandidate) {
    const iso = `${bestExpiryCandidate.year}-${pad2(bestExpiryCandidate.month)}-${pad2(bestExpiryCandidate.day)}`;
    return {
      rawText: ocrText,
      parsedDate: iso,
      confidence: bestExpiryCandidate.score,
      type: bestExpiryCandidate.score > 0.8 ? 'explicit_expiry' : 'isolated_date',
      details: `Detected date ${iso} from segment "${bestExpiryCandidate.line}"`,
      detectedMfgDate: parsedMfgDate ? `${parsedMfgDate.year}-${pad2(parsedMfgDate.month)}-${pad2(parsedMfgDate.day)}` : undefined,
    };
  }

  // 4. Fallback: Search the entire raw text for any valid date sequence
  const generalDate = extractDateFromSegment(normalizedText);
  if (generalDate) {
    const iso = `${generalDate.year}-${pad2(generalDate.month)}-${pad2(generalDate.day)}`;
    return {
      rawText: ocrText,
      parsedDate: iso,
      confidence: 0.65,
      type: 'isolated_date',
      details: `Extracted isolated date pattern: ${iso}`,
    };
  }

  return {
    rawText: ocrText,
    parsedDate: null,
    confidence: 0,
    type: 'not_found',
    details: 'Could not detect an expiration date from the scanned text.',
  };
}
