import express from 'express';
import http from 'http';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { HouseholdStore } from './store.js';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

app.use(cors());
app.use(express.json());

const store = new HouseholdStore();

// Map of roomCode -> Set of active WebSockets
const roomSubscriptions: Map<string, Set<WebSocket>> = new Map();

function broadcastToRoom(roomCode: string, payload: any, originSocket?: WebSocket) {
  const upper = roomCode.toUpperCase();
  const sockets = roomSubscriptions.get(upper);
  if (!sockets) return;

  const msg = JSON.stringify(payload);
  for (const client of sockets) {
    if (client !== originSocket && client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

// REST Endpoints
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.get('/api/rooms/:code', (req, res) => {
  const room = store.getOrCreateRoom(req.params.code);
  res.json(room);
});

app.post('/api/rooms/:code/items', (req, res) => {
  const updatedRoom = store.addItem(req.params.code, req.body);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

app.put('/api/rooms/:code/items/:id', (req, res) => {
  const updatedRoom = store.updateItem(req.params.code, req.body);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

app.delete('/api/rooms/:code/items/:id', (req, res) => {
  const updatedRoom = store.deleteItem(req.params.code, req.params.id);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

app.post('/api/rooms/:code/items/bulk', (req, res) => {
  const updatedRoom = store.bulkAddItems(req.params.code, req.body);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

app.put('/api/rooms/:code/meal-plan', (req, res) => {
  const updatedRoom = store.updateMealPlan(req.params.code, req.body);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

app.put('/api/rooms/:code/shopping-list', (req, res) => {
  const updatedRoom = store.updateShoppingList(req.params.code, req.body);
  broadcastToRoom(req.params.code, { type: 'ROOM_STATE', room: updatedRoom });
  res.json(updatedRoom);
});

// WebSocket Handling
wss.on('connection', (ws) => {
  let currentRoom: string | null = null;

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());

      if (message.type === 'JOIN_ROOM') {
        const roomCode = message.roomCode.toUpperCase();
        currentRoom = roomCode;

        if (!roomSubscriptions.has(roomCode)) {
          roomSubscriptions.set(roomCode, new Set());
        }
        roomSubscriptions.get(roomCode)!.add(ws);

        const room = store.getOrCreateRoom(roomCode);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'ADD_ITEM' && currentRoom) {
        const room = store.addItem(currentRoom, message.item);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'UPDATE_ITEM' && currentRoom) {
        const room = store.updateItem(currentRoom, message.item);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'DELETE_ITEM' && currentRoom) {
        const room = store.deleteItem(currentRoom, message.id);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'BULK_ADD_ITEMS' && currentRoom) {
        const room = store.bulkAddItems(currentRoom, message.items);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'UPDATE_SHOPPING_LIST' && currentRoom) {
        const room = store.updateShoppingList(currentRoom, message.shoppingList);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      } else if (message.type === 'UPDATE_MEAL_PLAN' && currentRoom) {
        const room = store.updateMealPlan(currentRoom, message.mealPlan);
        broadcastToRoom(currentRoom, { type: 'ROOM_STATE', room }, ws);
        ws.send(JSON.stringify({ type: 'ROOM_STATE', room }));
      }
    } catch (err) {
      console.error('Error handling WS message:', err);
    }
  });

  ws.on('close', () => {
    if (currentRoom && roomSubscriptions.has(currentRoom)) {
      roomSubscriptions.get(currentRoom)!.delete(ws);
      if (roomSubscriptions.get(currentRoom)!.size === 0) {
        roomSubscriptions.delete(currentRoom);
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🍎 Larder Sync Server running on http://localhost:${PORT}`);
  console.log(`⚡ WebSocket server running on ws://localhost:${PORT}/ws`);
});
