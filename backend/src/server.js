import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { isTrustedOrigin } from "./middlewares/originMiddleware.js";

const app = createApp();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => callback(null, origin && isTrustedOrigin(origin) ? origin : false),
    credentials: true
  }
});

io.on("connection", (socket) => {
  socket.emit("server:ready", { timestamp: new Date().toISOString() });
});

async function start() {
  await connectDatabase();
  httpServer.listen(env.port, () => {
    console.log(`HMS API listening on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start HMS API:", error);
  process.exit(1);
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}. Starting graceful shutdown.`);

  io.close(async () => {
    await disconnectDatabase();
    console.log("HMS API stopped");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
