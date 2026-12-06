const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static(path.join(__dirname, "public")));

let osBoardState = null;
const users = {};

io.on("connection", (socket) => {
  users[socket.id] = {
    name: "User-" + socket.id.slice(0, 4),
    color: `hsl(${Math.floor(Math.random() * 360)}, 85%, 50%)`,
    tab: "sched"
  };

  if (osBoardState) {
    socket.emit("sync-os", osBoardState);
  }
  socket.emit("user-info", users[socket.id]);
  io.emit("users-count", Object.keys(users).length);

  socket.on("request-sync", () => {
    if (osBoardState) socket.emit("sync-os", osBoardState);
  });

  socket.on("os-update", (data) => {
    if (!data) return;
    osBoardState = data;
    socket.broadcast.emit("sync-os", osBoardState);
  });

  socket.on("cursor-move", (pos) => {
    if (users[socket.id] && pos?.tab) users[socket.id].tab = pos.tab;
    socket.broadcast.emit("cursor-update", {
      id: socket.id,
      ...pos,
      user: users[socket.id]
    });
  });

  socket.on("disconnect", () => {
    delete users[socket.id];
    io.emit("cursor-remove", socket.id);
    io.emit("users-count", Object.keys(users).length);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`SysForge OS Live Server running on port ${PORT}`);
});
