const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.get("/", (req, res) => {
  res.send("LAST ISLE 3D SERVER ONLINE");
});

let players = new Map();

wss.on("connection", (ws) => {
  const id = Math.random().toString(36).slice(2, 10);

  players.set(id, ws);

  ws.send(JSON.stringify({
    type: "welcome",
    id,
    players: players.size
  }));

  ws.on("message", (data) => {
    let message;

    try {
      message = JSON.parse(data.toString());
    } catch {
      return;
    }

    if (message.type === "ping") {
      ws.send(JSON.stringify({ type: "pong" }));
      return;
    }

    if (message.type === "move" ||
        message.type === "join" ||
        message.type === "leave") {
      const packet = JSON.stringify({
        type: "update",
        id,
        data: message
      });

      for (const [playerId, player] of players) {
        if (playerId !== id && player.readyState === WebSocket.OPEN) {
          player.send(packet);
        }
      }
    }
  });

  ws.on("close", () => {
    players.delete(id);

    const packet = JSON.stringify({
      type: "player_left",
      id
    });

    for (const player of players.values()) {
      if (player.readyState === WebSocket.OPEN) {
        player.send(packet);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
  console.log("Last Isle server running on port " + PORT);
});
