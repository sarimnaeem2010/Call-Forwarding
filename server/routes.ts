import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";

interface ConnectedClient {
  ws: WebSocket;
  role: "forwarder" | "receiver";
  roomCode: string;
  joinedAt: number;
}

interface Room {
  code: string;
  forwarder: WebSocket | null;
  receiver: WebSocket | null;
  createdAt: number;
  callActive: boolean;
  callerNumber: string;
  callStartTime: number | null;
}

const rooms = new Map<string, Room>();
const clients = new Map<WebSocket, ConnectedClient>();

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function broadcastToRoom(roomCode: string, message: object, excludeWs?: WebSocket) {
  const room = rooms.get(roomCode);
  if (!room) return;

  const data = JSON.stringify(message);

  if (room.forwarder && room.forwarder !== excludeWs && room.forwarder.readyState === WebSocket.OPEN) {
    room.forwarder.send(data);
  }
  if (room.receiver && room.receiver !== excludeWs && room.receiver.readyState === WebSocket.OPEN) {
    room.receiver.send(data);
  }
}

function sendTo(ws: WebSocket, message: object) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

const roomCleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();

function cleanupClient(ws: WebSocket) {
  const client = clients.get(ws);
  if (!client) return;

  console.log("Client disconnected:", client.role, "room:", client.roomCode);

  const room = rooms.get(client.roomCode);
  if (room) {
    if (room.forwarder === ws) room.forwarder = null;
    if (room.receiver === ws) room.receiver = null;

    broadcastToRoom(client.roomCode, {
      type: "peer_disconnected",
      role: client.role,
    });

    if (!room.forwarder && !room.receiver) {
      const existingTimer = roomCleanupTimers.get(client.roomCode);
      if (existingTimer) clearTimeout(existingTimer);

      const code = client.roomCode;
      const timer = setTimeout(() => {
        const r = rooms.get(code);
        if (r && !r.forwarder && !r.receiver) {
          rooms.delete(code);
          console.log("Room expired:", code);
        }
        roomCleanupTimers.delete(code);
      }, 60000);
      roomCleanupTimers.set(code, timer);
    }
  }

  clients.delete(ws);
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/status", (_req, res) => {
    const roomList = Array.from(rooms.entries()).map(([code, room]) => ({
      code,
      hasForwarder: !!room.forwarder,
      hasReceiver: !!room.receiver,
      callActive: room.callActive,
      callerNumber: room.callerNumber,
      createdAt: room.createdAt,
    }));

    res.json({
      status: "online",
      activeRooms: rooms.size,
      connectedClients: clients.size,
      rooms: roomList,
      uptime: process.uptime(),
    });
  });

  app.get("/api/room/:code", (req, res) => {
    const room = rooms.get(req.params.code.toUpperCase());
    if (!room) {
      return res.status(404).json({ error: "Room not found" });
    }

    res.json({
      code: req.params.code.toUpperCase(),
      hasForwarder: !!room.forwarder,
      hasReceiver: !!room.receiver,
      callActive: room.callActive,
      callerNumber: room.callerNumber,
      createdAt: room.createdAt,
    });
  });

  const httpServer = createServer(app);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws: WebSocket, req) => {
    console.log("WebSocket client connected from:", req.headers.origin || "unknown origin");

    ws.on("message", (rawData: Buffer) => {
      try {
        const message = JSON.parse(rawData.toString());
        if (message.type !== "ping" && message.type !== "audio_data") {
          console.log("WS message:", message.type, message.code ? `code=${message.code}` : "");
        }

        switch (message.type) {
          case "create_room": {
            const code = generateRoomCode();
            console.log("Room created:", code);
            const room: Room = {
              code,
              forwarder: ws,
              receiver: null,
              createdAt: Date.now(),
              callActive: false,
              callerNumber: "",
              callStartTime: null,
            };
            rooms.set(code, room);
            clients.set(ws, {
              ws,
              role: "forwarder",
              roomCode: code,
              joinedAt: Date.now(),
            });
            sendTo(ws, { type: "room_created", code });
            break;
          }

          case "join_room": {
            const roomCode = (message.code as string).toUpperCase();
            console.log("Join attempt - code:", roomCode, "role:", message.role, "rooms available:", Array.from(rooms.keys()).join(", "));
            const room = rooms.get(roomCode);
            if (!room) {
              console.log("Room not found:", roomCode);
              sendTo(ws, { type: "error", message: `Room "${roomCode}" not found. Make sure the Android device created a room first.` });
              break;
            }

            const role = message.role as "forwarder" | "receiver";
            if (role === "forwarder" && room.forwarder) {
              sendTo(ws, { type: "error", message: "Room already has a forwarder" });
              break;
            }
            if (role === "receiver" && room.receiver) {
              sendTo(ws, { type: "error", message: "Room already has a receiver" });
              break;
            }

            if (role === "forwarder") room.forwarder = ws;
            else room.receiver = ws;

            const cleanupTimer = roomCleanupTimers.get(roomCode);
            if (cleanupTimer) {
              clearTimeout(cleanupTimer);
              roomCleanupTimers.delete(roomCode);
            }

            clients.set(ws, {
              ws,
              role,
              roomCode,
              joinedAt: Date.now(),
            });

            sendTo(ws, {
              type: "room_joined",
              code: roomCode,
              role,
              peerConnected: role === "forwarder" ? !!room.receiver : !!room.forwarder,
            });

            broadcastToRoom(roomCode, {
              type: "peer_connected",
              role,
            }, ws);
            break;
          }

          case "call_started": {
            const client = clients.get(ws);
            if (!client) break;
            const room = rooms.get(client.roomCode);
            if (!room) break;

            room.callActive = true;
            room.callerNumber = message.callerNumber || "Unknown";
            room.callStartTime = Date.now();

            broadcastToRoom(client.roomCode, {
              type: "call_started",
              callerNumber: room.callerNumber,
              startTime: room.callStartTime,
            });
            break;
          }

          case "call_ended": {
            const client2 = clients.get(ws);
            if (!client2) break;
            const room2 = rooms.get(client2.roomCode);
            if (!room2) break;

            const duration = room2.callStartTime
              ? Math.floor((Date.now() - room2.callStartTime) / 1000)
              : 0;

            room2.callActive = false;
            room2.callStartTime = null;

            broadcastToRoom(client2.roomCode, {
              type: "call_ended",
              duration,
              callerNumber: room2.callerNumber,
            });

            room2.callerNumber = "";
            break;
          }

          case "audio_data": {
            const client3 = clients.get(ws);
            if (!client3) break;

            broadcastToRoom(client3.roomCode, {
              type: "audio_data",
              data: message.data,
              from: client3.role,
            }, ws);
            break;
          }

          case "mute_changed": {
            const client4 = clients.get(ws);
            if (!client4) break;

            broadcastToRoom(client4.roomCode, {
              type: "mute_changed",
              role: client4.role,
              muted: message.muted,
            }, ws);
            break;
          }

          case "ping": {
            sendTo(ws, { type: "pong" });
            break;
          }

          default:
            console.log("Unknown message type:", message.type);
        }
      } catch (err) {
        console.error("Failed to parse WebSocket message:", err);
      }
    });

    ws.on("close", () => {
      console.log("WebSocket client disconnected");
      cleanupClient(ws);
    });

    ws.on("error", (err) => {
      console.error("WebSocket error:", err);
      cleanupClient(ws);
    });
  });

  console.log("WebSocket signaling server initialized on /ws");

  return httpServer;
}
