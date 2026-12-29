import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./src/platform/app.js";
import { initialize } from "./src/platform/store.js";

let io;
const app = express();
app.use(createApp(() => io.emit("workspace:changed")));
const server = createServer(app);
io = new Server(server, {
  cors: { origin: process.env.WEB_URL || "http://localhost:3000" },
});
await initialize();
export default server;
