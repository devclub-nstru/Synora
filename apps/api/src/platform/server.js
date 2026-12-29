import { createServer } from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { initialize } from "./store.js";

let io;
const server = createServer(createApp(() => io.emit("workspace:changed")));
io = new Server(server, {
  cors: { origin: process.env.WEB_URL || "http://localhost:3000" },
});
console.log("Starting database initialization...");
await initialize();
console.log("Database initialization completed.");
const port = Number(process.env.SYNORA_API_PORT || process.env.PORT || 4000);
server.on("error", (error) => {
  console.error(`Synora API could not listen on port ${port}:`, error.message);
  process.exitCode = 1;
});
server.listen(port, () => console.log(`Synora API listening on port ${port}`));
