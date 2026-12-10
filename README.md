# Larder — Smart Kitchen Pantry App

> **"Know what you have, use what expires first."**

Larder is a full-stack household pantry management web application designed to help households track groceries, catch items before they spoil, and plan meals around what needs to be used up first.

---

## Project Overview

Larder combines a real-time shared household inventory with browser-based OCR scanning, fuzzy grocery matching, expiry-prioritized recipe recommendations, a 7-day meal planner, and low-friction daily check-ins. Household members collaborate using a simple join code (such as `PEACH-42`) without creating accounts or passwords.

---

## Problem Statement

Households routinely waste edible food due to four everyday friction points:

1. **Lack of shared visibility**: Roommates, partners, and families forget what is already in the fridge or freezer, leading to duplicate purchases and forgotten leftovers.
2. **Tedious manual entry**: Typing every grocery item and expiration date after shopping is time-consuming, so people stop updating their inventory.
3. **Messy real-world packaging & receipts**: Printed packaging often mixes manufacturing (`MFG`) and expiry (`EXP`) dates, uses relative rules (*"Best before 6 months from manufacture"*), or suffers from smudges, while grocery receipts abbreviate product names (e.g., `ORG BABY SPNCH`, `WHL MILK 1GAL`).
4. **Generic meal planning**: Standard recipe and meal-planning tools ignore shelf life, allowing perishable ingredients to spoil while pantry staples get used instead.

Larder addresses these problems by automating input with client-side OCR, syncing household state in real time via join codes, ranking recipes by ingredient expiration urgency, and keeping inventory accurate through quick daily yes/no micro-check-ins.

---

## Key Features

### 1. Shared Household Digital Pantry
- **Zero-Setup Join-Codes**: Share and sync a pantry across devices using a short room code (defaults to `PEACH-42`, customizable up to 12 characters) with no user accounts or passwords.
- **Storage Organization & Filtering**: Filter by storage location (**Fridge**, **Freezer**, **Pantry**, **Spices**), urgency status (**All**, **Expiring Soon**, **Expired**, **Fresh**), or search query, and sort by expiry date, name, or recently added date.
- **Countdown Badges & Quick Actions**: Color-coded status badges (`Expired Xd ago`, `Expires TODAY!`, `Expires Tomorrow`, `X days left`), inline quantity steppers, consume/delete actions, and one-tap **Freeze** (moves an item to the freezer and resets its expiry to `+90` days from today).
- **Autocomplete Manual Entry**: Typing an item name suggests matches from the built-in grocery dictionary to pre-fill category, default storage location, unit, and typical shelf life, alongside quick date presets (`+3 Days` to `+6 Months`).

### 2. Camera-Based Expiry Date Scanner
- **Multiple Input Modes**: Capture directly from a webcam/phone camera (`getUserMedia`), upload a photo, or test immediately with built-in sample labels.
- **Browser-Side OCR & Heuristic Date Engine**: Uses `tesseract.js` combined with a custom parser ([`expiryParser.ts`](client/src/utils/expiryParser.ts)) that:
  - Distinguishes manufacturing/packaging prefixes (`MFG`, `MFD`, `MFR`, `PROD`, `PRD`, `PKD`, `PKG`) from expiry prefixes (`EXP`, `BEST BEFORE`, `USE BY`, `BBD`, `SELL BY`).
  - Resolves relative shelf-life statements (e.g., *"BEST BEFORE 6 MONTHS FROM MFG"* combined with a `04/2026` manufacture date).
  - Repairs common OCR character-to-digit misreads (`O` $\rightarrow$ `0`, `I`/`l`/`|` $\rightarrow$ `1`, `S` $\rightarrow$ `5`, `B` $\rightarrow$ `8`, `Z` $\rightarrow$ `2`).
  - Displays confidence score, parsed reasoning, and an editable confirmation form.

### 3. Smart Grocery Receipt Scanner
- **Receipt Capture & 1-Click Sample**: Supports live camera capture, receipt image upload, or a pre-loaded sample supermarket receipt.
- **Noise Filtering & Fuzzy Dictionary Matching**: Strips headers, cashier metadata, card numbers, timestamps, subtotals, and tax lines, then matches abbreviated line items against a 91-item grocery dictionary ([`groceryDictionary.ts`](client/src/data/groceryDictionary.ts)) using token overlap and Levenshtein similarity.
- **Automatic Shelf-Life Assignment & Bulk Review**: Pre-populates category, storage location, price (if present), and estimated expiry date in an editable checklist before bulk-adding selected items to the pantry.

### 4. Expiry-First Recipe Recommender
- **Urgency-Weighted Ranking**: Scores recipes from the built-in catalog (9 curated recipes) based on both ingredient coverage and how soon matched pantry items expire—prioritizing ingredients expiring today, tomorrow, or within 48 hours.
- **Dietary & Lifestyle Filters**: Filter by **Vegetarian**, **Vegan**, **High Protein**, **Gluten-Free**, **Dairy-Free**, **Quick (<20 min)**, **Low Carb**, or recipes with at least 65% of non-staple ingredients already in your pantry.
- **Shopping List & Meal Plan Integration**: Inspect step-by-step instructions, check available vs. missing ingredients, add missing ingredients to the household shopping list in one click, or assign a recipe directly to today's dinner slot.

### 5. Expiry-Aware Weekly Meal Scheduler & Shared Shopping List
- **7-Day Meal Planner**: Plan **Breakfast**, **Lunch**, and **Dinner** across a 7-day calendar (`Monday`–`Sunday`).
- **Expiry Conflict Warnings**: Alerts you when a scheduled recipe relies on a pantry ingredient whose expiry date falls *before* the planned meal date.
- **Week Sync & Pantry Transfer**: Sync all missing ingredients from the week's planned meals into the **Shopping List**, check items off while shopping, and transfer bought items straight into the pantry with inferred shelf lives.

### 6. Low-Friction Daily Check-Ins
- **Targeted Micro-Audits**: Surfaces up to 3 high-priority questions per day for expired items, items expiring within 2 days, or perishables (Dairy, Produce, Meat & Seafood) within 4 days of expiry.
- **One-Tap Outcomes**: Respond with **Still have it**, **Used it up!** (triggers celebratory confetti and removes the item), **Spoiled**, or **Extend expiry by +3 days**.

---

## Technologies and Frameworks Used

### Frontend (`client/`)
- **React 19** & **TypeScript**
- **Vite 6** (dev server with `/api` and `/ws` proxy + production bundler)
- **Tailwind CSS 3** & **PostCSS / Autoprefixer**
- **Tesseract.js 6** (client-side optical character recognition)
- **Lucide React** (icons) & **canvas-confetti** (waste-prevention feedback)
- **Vitest 3** (unit testing)

### Backend (`server/`)
- **Node.js** & **Express 4** (REST API)
- **ws** (WebSocket server for real-time room state synchronization)
- **CORS** & **TypeScript** (`tsx` watch mode in development)
- **Local JSON File Persistence** (`server/data/rooms.json` managed by `HouseholdStore`)

---

## How the Application Works

```text
larder/
├── package.json                        # Root orchestration scripts
├── .gitignore
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts                  # Dev proxy (/api -> :3001, /ws -> ws://:3001)
│   └── src/
│       ├── App.tsx                     # Root state, tab routing, modal orchestration
│       ├── components/
│       │   ├── Header.tsx              # Navigation, check-in trigger, room code switcher
│       │   ├── PantryList.tsx          # Inventory grid, filters, quantity/freeze controls
│       │   ├── AddItemModal.tsx        # Manual entry with dictionary autocomplete
│       │   ├── ExpiryScannerModal.tsx  # Camera/upload/sample expiry OCR modal
│       │   ├── ReceiptScannerModal.tsx # Receipt OCR & bulk review table
│       │   ├── RecipeRecommender.tsx   # Expiry-ranked recipes & dietary filters
│       │   ├── MealScheduler.tsx       # 7-day planner with expiry risk warnings
│       │   ├── ShoppingListModal.tsx   # Shared shopping list & pantry transfer
│       │   └── DailyCheckInModal.tsx   # Yes/no daily micro-audit modal
│       ├── data/
│       │   ├── groceryDictionary.ts    # 91 canonical items, aliases, shelf lives
│       │   └── recipeDatabase.ts       # 9 recipes with ingredients & dietary tags
│       ├── types/index.ts              # Shared TypeScript interfaces
│       ├── utils/
│       │   ├── expiryParser.ts         # Heuristic date & MFG/EXP parser
│       │   ├── receiptParser.ts        # Noise filter & fuzzy matcher
│       │   ├── recipeMatcher.ts        # Expiry-urgency scoring & dietary filtering
│       │   ├── dailyCheckIn.ts         # Priority check-in question generator
│       │   ├── sampleImages.ts         # Embedded SVG sample receipt & labels
│       │   └── syncClient.ts           # WebSocket + REST + localStorage sync client
│       └── tests/
│           ├── expiryParser.test.ts
│           ├── receiptParser.test.ts
│           └── recipeMatcher.test.ts
└── server/
    ├── package.json
    └── src/
        ├── index.ts                    # Express REST endpoints + WebSocket hub (/ws)
        ├── store.ts                    # HouseholdStore with disk persistence
        └── mockData.ts                 # Starter room seed data generator
```

### Data & Sync Flow
1. **Room Initialization & Sync**: On load, [`SyncClient`](client/src/utils/syncClient.ts) loads any cached room state from `localStorage`, fetches the room via `GET /api/rooms/:code`, and opens a WebSocket connection (`/ws`) sending `JOIN_ROOM`.
2. **Real-Time Broadcasts**: Updates (`ADD_ITEM`, `UPDATE_ITEM`, `DELETE_ITEM`, `BULK_ADD_ITEMS`, `UPDATE_SHOPPING_LIST`, `UPDATE_MEAL_PLAN`) are persisted by [`HouseholdStore`](server/src/store.ts) to `server/data/rooms.json` and broadcast to all other clients in the same room (falling back to REST endpoints if the WebSocket is temporarily offline).
3. **Client-Side Scanning**: Both the expiry scanner and receipt scanner run `tesseract.js` directly in the browser (no external OCR API keys required) and pass extracted text into deterministic TypeScript parsers before saving items to the room.
4. **Expiry-Driven Recommendations**: [`matchAndRankRecipes`](client/src/utils/recipeMatcher.ts) fuzzy-matches pantry items against recipe ingredients, weights each match by days remaining until expiry, and surfaces dishes that rescue expiring food first.

---

## Installation and Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**

### 1. Install Dependencies
Install dependencies for both the backend server and frontend client:

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Run in Development Mode
Start the backend and frontend in two separate terminals (either from the root directory or inside each workspace):

**From the project root (`larder/`):**
```bash
# Terminal 1 — Express + WebSocket dev server with hot reload (port 3001)
npm run dev:server

# Terminal 2 — Vite React dev server with /api & /ws proxy (port 5173)
npm run dev:client
```

*(Or run `npm run dev` inside `server/` and `npm run dev` inside `client/`.)*

Open **[http://localhost:5173](http://localhost:5173)** in your browser.
- The backend listens on `http://localhost:3001` by default (configurable via the `PORT` environment variable) and exposes `GET /api/health`.
- To test multi-device sync locally, open a second browser tab or incognito window at `http://localhost:5173` using the same room code (e.g., `PEACH-42`).

### 3. Build & Run in Production Mode
Compile both workspaces from the root directory:

```bash
npm run build
```

This runs `tsc` in `server/` (outputting to `server/dist/`) and `tsc && vite build` in `client/` (outputting to `client/dist/`).

To run the compiled server and preview the built frontend:

```bash
# Terminal 1 — Start compiled server (node dist/index.js)
cd server
npm start

# Terminal 2 — Preview built client
cd client
npm run preview
```

### 4. Run Unit Tests
Execute the Vitest suite from the project root or `client/`:

```bash
npm test
```

Verified suite coverage in `client/src/tests/`:
- `expiryParser.test.ts` (6 tests): OCR digit normalization, explicit date formats, `MFG` vs `EXP` precedence, relative *"Best before X months from MFG"* calculation, and isolated dates.
- `receiptParser.test.ts` (2 tests): Abbreviated grocery matching and full receipt noise filtering/price extraction.
- `recipeMatcher.test.ts` (2 tests): Expiry-urgency ranking priority and dietary tag filtering.

---

## Screenshots

No screenshots are currently included in this repository. Once captured, you can store them in a `docs/screenshots/` directory and embed them here:

```markdown
<!--
![Digital Pantry](docs/screenshots/pantry.png)
![Camera Expiry & Receipt Scanners](docs/screenshots/scanners.png)
![Expiry-First Recipe Recommender](docs/screenshots/recipes.png)
![Weekly Meal Planner](docs/screenshots/meal-planner.png)
-->
```
