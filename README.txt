LAST ISLE 3D — ONLINE SERVER PACKAGE

What this package currently provides:
- Serves the browser game at /game
- WebSocket endpoint on the same Render service (wss://YOUR-SERVICE.onrender.com)
- A shared 100-player relay room
- Join, live position updates, and leave notifications
- Basic health endpoint at /

IMPORTANT LIMITATION:
This is not yet a complete authoritative Battle Royale backend. The current game client synchronizes player positions/appearance only. Weapon shots, server-validated damage, shared health, kill attribution, matchmaking queues, match countdown/results, anti-cheat, and persistent match records are not implemented. Do not advertise this build as full cross-player combat BR yet.

RENDER SETTINGS:
- Runtime: Node
- Build command: npm install
- Start command: npm start
- Instance type: Free is okay for testing; free services may sleep and cause reconnect delays.

GITHUB:
Upload package.json, server.js, README.txt, and public/index.html to the root of the repository. Commit the changes, then redeploy the Render Web Service.

TEST:
- Open https://YOUR-SERVICE.onrender.com/health (or /) and confirm JSON status online.
- Open https://YOUR-SERVICE.onrender.com/game to load the game.
- The client WebSocket URL currently points to wss://last-isle-server.onrender.com. If your Render service has a different name, change ONLINE_SOCKET_URL in public/index.html to wss://YOUR-SERVICE.onrender.com.
