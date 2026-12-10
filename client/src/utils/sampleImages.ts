/**
 * Generates test images and text mocks for instant 1-click testing of receipt OCR and packaging OCR
 */

export interface TestSample {
  id: string;
  name: string;
  type: 'receipt' | 'expiry_label';
  description: string;
  simulatedOcrText: string;
  dataUrl: string;
}

function createReceiptSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="520" viewBox="0 0 380 520">
    <rect width="380" height="520" fill="#fcfbf7" stroke="#e5e0d8" stroke-width="2"/>
    <!-- Receipt Header -->
    <text x="190" y="40" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle" fill="#222">GREEN HARVEST MARKET #042</text>
    <text x="190" y="60" font-family="monospace" font-size="11" text-anchor="middle" fill="#666">1084 MARKET STREET</text>
    <text x="190" y="78" font-family="monospace" font-size="11" text-anchor="middle" fill="#666">09/14/2026 14:32 CASHIER: ALEX</text>
    <line x1="30" y1="95" x2="350" y2="95" stroke="#888" stroke-dasharray="4"/>
    <!-- Items -->
    <text x="40" y="125" font-family="monospace" font-size="13" fill="#111">ORG BABY SPNCH</text>
    <text x="340" y="125" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$2.99 T</text>

    <text x="40" y="155" font-family="monospace" font-size="13" fill="#111">WHL MILK 1GAL</text>
    <text x="340" y="155" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$4.29</text>

    <text x="40" y="185" font-family="monospace" font-size="13" fill="#111">CHKN BRST BNLSS</text>
    <text x="340" y="185" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$8.49</text>

    <text x="40" y="215" font-family="monospace" font-size="13" fill="#111">GREEK YOGURT PLAIN</text>
    <text x="340" y="215" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$4.19</text>

    <text x="40" y="245" font-family="monospace" font-size="13" fill="#111">HASS AVOCADO 4PK</text>
    <text x="340" y="245" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$3.99</text>

    <text x="40" y="275" font-family="monospace" font-size="13" fill="#111">KRAFT CHDR SHRED</text>
    <text x="340" y="275" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$3.49</text>

    <text x="40" y="305" font-family="monospace" font-size="13" fill="#111">JASMINE RICE 2LB</text>
    <text x="340" y="305" font-family="monospace" font-size="13" text-anchor="end" fill="#111">$4.89</text>

    <line x1="30" y1="330" x2="350" y2="330" stroke="#888" stroke-dasharray="4"/>
    <!-- Totals -->
    <text x="40" y="360" font-family="monospace" font-size="13" fill="#555">SUBTOTAL</text>
    <text x="340" y="360" font-family="monospace" font-size="13" text-anchor="end" fill="#555">$32.33</text>

    <text x="40" y="385" font-family="monospace" font-size="13" fill="#555">TAX 8.25%</text>
    <text x="340" y="385" font-family="monospace" font-size="13" text-anchor="end" fill="#555">$2.67</text>

    <text x="40" y="420" font-family="monospace" font-size="16" font-weight="bold" fill="#000">TOTAL</text>
    <text x="340" y="420" font-family="monospace" font-size="16" font-weight="bold" text-anchor="end" fill="#000">$35.00</text>

    <text x="190" y="465" font-family="monospace" font-size="11" text-anchor="middle" fill="#777">VISA CARD ************4921</text>
    <text x="190" y="485" font-family="monospace" font-size="12" font-weight="bold" text-anchor="middle" fill="#444">THANK YOU FOR SHOPPING WITH US</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createMfgExpSvgDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220">
    <rect width="360" height="220" fill="#ffffff" stroke="#999" stroke-width="2" rx="10"/>
    <rect x="20" y="20" width="320" height="180" fill="#f8fafc" rx="6"/>
    <!-- Dot matrix style printed label -->
    <text x="40" y="60" font-family="monospace" font-size="13" fill="#64748b">ORGANIC OAT BEVERAGE 32 FL OZ</text>
    <text x="40" y="105" font-family="monospace" font-size="20" font-weight="bold" fill="#0f172a">MFG: 03/12/2026</text>
    <text x="40" y="145" font-family="monospace" font-size="22" font-weight="bold" fill="#dc2626">EXP: 25/09/2026</text>
    <text x="40" y="180" font-family="monospace" font-size="11" fill="#475569">LOT: L4092B  KEEP REFRIGERATED</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createBestBeforeMonthsSvg(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220">
    <rect width="360" height="220" fill="#fffbeb" stroke="#d97706" stroke-width="2" rx="10"/>
    <rect x="20" y="20" width="320" height="180" fill="#ffffff" rx="6"/>
    <text x="40" y="60" font-family="monospace" font-size="14" font-weight="bold" fill="#78350f">WHOLE GRAIN QUINOA 16 OZ</text>
    <text x="40" y="100" font-family="monospace" font-size="16" fill="#1e293b">MFG DATE: 04/2026</text>
    <text x="40" y="135" font-family="monospace" font-size="15" font-weight="bold" fill="#b45309">BEST BEFORE 6 MONTHS FROM MFG</text>
    <text x="40" y="175" font-family="monospace" font-size="12" fill="#64748b">STORE IN A COOL, DRY PLACE</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const TEST_SAMPLES: TestSample[] = [
  {
    id: 'sample-receipt-1',
    name: 'Grocery Receipt (Market #042)',
    type: 'receipt',
    description: 'Real-world grocery register receipt with item abbreviations, price tags, and register headers.',
    simulatedOcrText: `GREEN HARVEST MARKET #042
1084 MARKET STREET
09/14/2026 14:32 CASHIER: ALEX
--------------------------------
ORG BABY SPNCH      $2.99 T
WHL MILK 1GAL       $4.29
CHKN BRST BNLSS     $8.49
GREEK YOGURT PLAIN  $4.19
HASS AVOCADO 4PK    $3.99
KRAFT CHDR SHRED    $3.49
JASMINE RICE 2LB    $4.89
--------------------------------
SUBTOTAL           $32.33
TAX 8.25%           $2.67
TOTAL              $35.00
VISA CARD ************4921
AUTH: 884102
THANK YOU FOR SHOPPING WITH US`,
    dataUrl: createReceiptSvgDataUrl(),
  },
  {
    id: 'sample-expiry-mfg-exp',
    name: 'Carton with MFG & EXP dates',
    type: 'expiry_label',
    description: 'Carton label containing both Manufacturing (03/12/2026) and Expiry (25/09/2026) stamps.',
    simulatedOcrText: `ORGANIC OAT BEVERAGE 32 FL OZ
LOT: L4092B
MFG: 03/12/2026
EXP: 25/09/2026
KEEP REFRIGERATED AFTER OPENING`,
    dataUrl: createMfgExpSvgDataUrl(),
  },
  {
    id: 'sample-expiry-relative',
    name: 'Best Before 6 Months From MFG',
    type: 'expiry_label',
    description: 'Label with relative duration format: "BEST BEFORE 6 MONTHS FROM MFG 04/2026"',
    simulatedOcrText: `WHOLE GRAIN QUINOA 16 OZ
MFG DATE: 04/2026
BEST BEFORE 6 MONTHS FROM MFG
STORE IN A COOL, DRY PLACE
PACKAGED IN FACILITY HANDLING NUTS`,
    dataUrl: createBestBeforeMonthsSvg(),
  },
];
