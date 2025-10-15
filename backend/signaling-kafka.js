
import mysql from "mysql2/promise";
import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
app.use(express.json());

let db;
while (!db) {
  try {
    db = await mysql.createConnection({
      host: process.env.DB_HOST || "db", 
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "root",
      database: process.env.DB_NAME || "olapdb",
    });
    console.log("✅ Connected to MySQL!");
  } catch (err) {
    console.log("Waiting for MySQL to be ready...");
    await new Promise((res) => setTimeout(res, 2000));
  }
}

app.get("/", (req, res) => {
  res.send("Backend connected to MySQL + Socket.IO signaling server running!");
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const peers = new Map();

io.on("connection", (socket) => {
  console.log("🔌 New client connected:", socket.id);

  socket.on("offer", (data) => {
    console.log("📡 Received offer from", socket.id);
    socket.broadcast.emit("offer", data);
  });

  socket.on("answer", (data) => {
    console.log("💬 Received answer from", socket.id);
    socket.broadcast.emit("answer", data);
  });

  socket.on("candidate", (data) => {
    console.log("🧊 ICE candidate from", socket.id);
    socket.broadcast.emit("candidate", data);
  });

  socket.on("chat", (msg) => {
    console.log("💬 Chat message:", msg);
    io.emit("chat", { sender: socket.id, text: msg });
  });

  socket.on("disconnect", () => {
    console.log("❌ Client disconnected:", socket.id);
    peers.delete(socket.id);
  });
});

server.listen(5000, () => {
  console.log("✅ Socket.IO signaling server running on port 5000");
});
