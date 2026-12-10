import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createDefaultRoom, ServerHouseholdRoom, ServerMealPlanDay, ServerPantryItem, ServerShoppingItem } from './mockData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'rooms.json');

export class HouseholdStore {
  private rooms: Map<string, ServerHouseholdRoom> = new Map();

  constructor() {
    this.ensureDataDir();
    this.loadFromDisk();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        for (const [code, room] of Object.entries(parsed)) {
          this.rooms.set(code.toUpperCase(), room as ServerHouseholdRoom);
        }
      }
    } catch (err) {
      console.warn('Could not read saved rooms.json, starting fresh:', err);
    }
  }

  private saveToDisk() {
    try {
      this.ensureDataDir();
      const obj: Record<string, ServerHouseholdRoom> = {};
      for (const [k, v] of this.rooms.entries()) {
        obj[k] = v;
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(obj, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save rooms to disk:', err);
    }
  }

  public getOrCreateRoom(code: string): ServerHouseholdRoom {
    const upper = code.trim().toUpperCase();
    let room = this.rooms.get(upper);
    if (!room) {
      room = createDefaultRoom(upper);
      this.rooms.set(upper, room);
      this.saveToDisk();
    }
    return room;
  }

  public addItem(code: string, item: ServerPantryItem): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    room.items.push(item);
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }

  public updateItem(code: string, item: ServerPantryItem): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    const idx = room.items.findIndex(i => i.id === item.id);
    if (idx >= 0) {
      room.items[idx] = item;
    } else {
      room.items.push(item);
    }
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }

  public deleteItem(code: string, itemId: string): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    room.items = room.items.filter(i => i.id !== itemId);
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }

  public bulkAddItems(code: string, items: ServerPantryItem[]): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    room.items.push(...items);
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }

  public updateShoppingList(code: string, list: ServerShoppingItem[]): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    room.shoppingList = list;
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }

  public updateMealPlan(code: string, plan: ServerMealPlanDay[]): ServerHouseholdRoom {
    const room = this.getOrCreateRoom(code);
    room.mealPlan = plan;
    room.lastUpdated = new Date().toISOString();
    this.saveToDisk();
    return room;
  }
}
