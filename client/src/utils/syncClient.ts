import { HouseholdRoom, PantryItem, ShoppingItem, MealPlanDay, SyncMessage } from '../types';

export type ConnectionStatus = 'connected' | 'connecting' | 'offline';

export class SyncClient {
  private roomCode: string;
  private socket: WebSocket | null = null;
  private listeners: Set<(room: HouseholdRoom) => void> = new Set();
  private statusListeners: Set<(status: ConnectionStatus) => void> = new Set();
  private status: ConnectionStatus = 'connecting';
  private currentRoom: HouseholdRoom | null = null;
  private reconnectTimer: any = null;

  constructor(initialRoomCode: string) {
    this.roomCode = initialRoomCode.toUpperCase();
    this.init();
  }

  public setRoomCode(code: string) {
    const clean = code.trim().toUpperCase();
    if (clean === this.roomCode) return;
    this.roomCode = clean;
    localStorage.setItem('larder_last_room', clean);
    this.connect();
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public subscribe(cb: (room: HouseholdRoom) => void) {
    this.listeners.add(cb);
    if (this.currentRoom) cb(this.currentRoom);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public onStatusChange(cb: (status: ConnectionStatus) => void) {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => {
      this.statusListeners.delete(cb);
    };
  }

  private setStatus(newStatus: ConnectionStatus) {
    this.status = newStatus;
    this.statusListeners.forEach(cb => cb(newStatus));
  }

  private notify(room: HouseholdRoom) {
    this.currentRoom = room;
    // Cache locally
    try {
      localStorage.setItem(`larder_room_${room.code}`, JSON.stringify(room));
    } catch {}
    this.listeners.forEach(cb => cb(room));
  }

  private async fetchRoomRest(): Promise<HouseholdRoom | null> {
    try {
      const res = await fetch(`/api/rooms/${this.roomCode}`);
      if (res.ok) {
        const data = await res.json();
        return data as HouseholdRoom;
      }
    } catch (e) {
      console.warn('REST fetch failed:', e);
    }
    return null;
  }

  private init() {
    // Check local storage first
    const cached = localStorage.getItem(`larder_room_${this.roomCode}`);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        this.currentRoom = parsed;
        this.notify(parsed);
      } catch {}
    }

    this.connect();
  }

  private connect() {
    if (this.socket) {
      try {
        this.socket.close();
      } catch {}
    }

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.setStatus('connecting');

    // First do a fast REST fetch
    this.fetchRoomRest().then(room => {
      if (room) {
        this.notify(room);
        this.setStatus('connected');
      }
    });

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.setStatus('connected');
        this.socket?.send(JSON.stringify({ type: 'JOIN_ROOM', roomCode: this.roomCode }));
      };

      this.socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ROOM_STATE' && msg.room) {
            this.notify(msg.room);
          }
        } catch (err) {
          console.error('Error parsing sync message:', err);
        }
      };

      this.socket.onclose = () => {
        this.setStatus('offline');
        // Schedule auto-reconnect
        this.reconnectTimer = setTimeout(() => {
          this.connect();
        }, 4000);
      };

      this.socket.onerror = () => {
        this.setStatus('offline');
      };
    } catch (err) {
      this.setStatus('offline');
      this.reconnectTimer = setTimeout(() => this.connect(), 5000);
    }
  }

  private send(msg: SyncMessage) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(msg));
    } else {
      // Fallback: Send via REST
      this.sendRest(msg);
    }
  }

  private async sendRest(msg: SyncMessage) {
    try {
      if (msg.type === 'ADD_ITEM') {
        const res = await fetch(`/api/rooms/${this.roomCode}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.item),
        });
        if (res.ok) this.notify(await res.json());
      } else if (msg.type === 'UPDATE_ITEM') {
        const res = await fetch(`/api/rooms/${this.roomCode}/items/${msg.item.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.item),
        });
        if (res.ok) this.notify(await res.json());
      } else if (msg.type === 'DELETE_ITEM') {
        const res = await fetch(`/api/rooms/${this.roomCode}/items/${msg.id}`, {
          method: 'DELETE',
        });
        if (res.ok) this.notify(await res.json());
      } else if (msg.type === 'BULK_ADD_ITEMS') {
        const res = await fetch(`/api/rooms/${this.roomCode}/items/bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.items),
        });
        if (res.ok) this.notify(await res.json());
      } else if (msg.type === 'UPDATE_SHOPPING_LIST') {
        const res = await fetch(`/api/rooms/${this.roomCode}/shopping-list`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.shoppingList),
        });
        if (res.ok) this.notify(await res.json());
      } else if (msg.type === 'UPDATE_MEAL_PLAN') {
        const res = await fetch(`/api/rooms/${this.roomCode}/meal-plan`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg.mealPlan),
        });
        if (res.ok) this.notify(await res.json());
      }
    } catch (e) {
      console.warn('REST fallback failed:', e);
    }
  }

  // Action methods
  public addItem(item: PantryItem) {
    this.send({ type: 'ADD_ITEM', item });
    if (this.currentRoom) {
      const copy = { ...this.currentRoom, items: [...this.currentRoom.items, item] };
      this.notify(copy);
    }
  }

  public updateItem(item: PantryItem) {
    this.send({ type: 'UPDATE_ITEM', item });
    if (this.currentRoom) {
      const items = this.currentRoom.items.map(i => (i.id === item.id ? item : i));
      this.notify({ ...this.currentRoom, items });
    }
  }

  public deleteItem(id: string) {
    this.send({ type: 'DELETE_ITEM', id });
    if (this.currentRoom) {
      const items = this.currentRoom.items.filter(i => i.id !== id);
      this.notify({ ...this.currentRoom, items });
    }
  }

  public bulkAddItems(items: PantryItem[]) {
    this.send({ type: 'BULK_ADD_ITEMS', items });
    if (this.currentRoom) {
      const updated = { ...this.currentRoom, items: [...this.currentRoom.items, ...items] };
      this.notify(updated);
    }
  }

  public updateShoppingList(shoppingList: ShoppingItem[]) {
    this.send({ type: 'UPDATE_SHOPPING_LIST', shoppingList });
    if (this.currentRoom) {
      this.notify({ ...this.currentRoom, shoppingList });
    }
  }

  public updateMealPlan(mealPlan: MealPlanDay[]) {
    this.send({ type: 'UPDATE_MEAL_PLAN', mealPlan });
    if (this.currentRoom) {
      this.notify({ ...this.currentRoom, mealPlan });
    }
  }
}
