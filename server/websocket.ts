import { WebSocketServer, WebSocket } from "ws";
import { Server } from "http";
import { verifyAccessToken } from "./auth";

interface Client {
  userId: string;
  ws: WebSocket;
}

const clients = new Map<string, Client>();

export function setupWebSocket(httpServer: Server) {
  const wss = new WebSocketServer({ 
    server: httpServer,
    path: "/ws"
  });

  wss.on("connection", (ws: WebSocket, req) => {
    console.log("WebSocket connection attempt");

    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const token = url.searchParams.get("token");

    if (!token) {
      console.log("No token provided, closing connection");
      ws.close(1008, "No token provided");
      return;
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      console.log("Invalid token, closing connection");
      ws.close(1008, "Invalid token");
      return;
    }

    const userId = payload.userId;
    clients.set(userId, { userId, ws });
    console.log(`User ${userId} connected via WebSocket`);

    broadcastPresence(userId, "online");

    ws.on("message", (data: string) => {
      try {
        const message = JSON.parse(data.toString());
        handleMessage(userId, message);
      } catch (error) {
        console.error("Error processing message:", error);
      }
    });

    ws.on("close", () => {
      clients.delete(userId);
      console.log(`User ${userId} disconnected`);
      broadcastPresence(userId, "offline");
    });

    ws.on("error", (error) => {
      console.error(`WebSocket error for user ${userId}:`, error);
    });
  });

  console.log("WebSocket server initialized");
}

function handleMessage(userId: string, message: any) {
  if (message.type === "chat.send") {
    const { receiverId, content, chatId } = message.data;
    
    const receiverClient = clients.get(receiverId);
    if (receiverClient && receiverClient.ws.readyState === WebSocket.OPEN) {
      receiverClient.ws.send(JSON.stringify({
        type: "chat.message",
        data: {
          chatId,
          senderId: userId,
          content,
          createdAt: new Date().toISOString(),
        },
      }));
    }

    const senderClient = clients.get(userId);
    if (senderClient && senderClient.ws.readyState === WebSocket.OPEN) {
      senderClient.ws.send(JSON.stringify({
        type: "chat.message.sent",
        data: {
          chatId,
          content,
          createdAt: new Date().toISOString(),
        },
      }));
    }
  } else if (message.type === "notification") {
    const { recipientId, notification } = message.data;
    const recipientClient = clients.get(recipientId);
    if (recipientClient && recipientClient.ws.readyState === WebSocket.OPEN) {
      recipientClient.ws.send(JSON.stringify({
        type: "notification",
        data: notification,
      }));
    }
  }
}

function broadcastPresence(userId: string, status: "online" | "offline") {
  const message = JSON.stringify({
    type: "presence",
    data: { userId, status },
  });

  clients.forEach((client) => {
    if (client.userId !== userId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  });
}

export function sendNotification(userId: string, notification: any) {
  const client = clients.get(userId);
  if (client && client.ws.readyState === WebSocket.OPEN) {
    client.ws.send(JSON.stringify({
      type: "notification",
      data: notification,
    }));
  }
}
