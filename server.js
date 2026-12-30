'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const clients = new Map();
const MAX_PLAYERS = 100;
const MAX_MESSAGE = 8 * 1024;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;
  if (pathname === '/health' || pathname === '/') {
    const body = JSON.stringify({name:'LAST ISLE 3D SERVER',status:'online',players:clients.size,maxPlayers:MAX_PLAYERS});
    res.writeHead(200, {'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    return res.end(body);
  }
  if (pathname === '/game' || pathname === '/index.html') {
    const file = path.join(ROOT,'public','index.html');
    res.writeHead(200, {'content-type':'text/html; charset=utf-8','cache-control':'no-store'});
    return fs.createReadStream(file).pipe(res);
  }
  res.writeHead(404, {'content-type':'text/plain'}); res.end('Not found');
});
const wss = new WebSocketServer({server, maxPayload:MAX_MESSAGE, perMessageDeflate:false});
function send(ws, obj) { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj)); }
function broadcast(obj, except) {
  const data = JSON.stringify(obj);
  for (const [ws] of clients) if (ws !== except && ws.readyState === WebSocket.OPEN) ws.send(data);
}
function cleanName(v) { return String(v || 'Player').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,14) || 'Player'; }
function safeNumber(v, fallback=0, min=-10000, max=10000) {
  const n = Number(v); return Number.isFinite(n) ? Math.max(min,Math.min(max,n)) : fallback;
}
wss.on('connection', (ws) => {
  if (clients.size >= MAX_PLAYERS) { send(ws,{type:'full',message:'Room is full'}); return ws.close(1008,'Room full'); }
  ws.isAlive = true;
  ws.on('pong',()=>{ws.isAlive=true;});
  ws.on('message',(raw)=>{
    let msg; try { msg=JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'join') {
      if (clients.has(ws)) return;
      const id = `p_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36).slice(-4)}`;
      const player = {id,name:cleanName(msg.name),color:/^#[0-9a-f]{6}$/i.test(msg.color||'')?msg.color:'#42b9d6',x:safeNumber(msg.x),y:safeNumber(msg.y),z:safeNumber(msg.z),rotation:safeNumber(msg.rotation)};
      clients.set(ws,player);
      send(ws,{type:'welcome',id,players:[...clients.values()].filter(p=>p.id!==id)});
      broadcast({type:'update',id,data:{type:'join',...player}},ws);
      return;
    }
    const player = clients.get(ws);
    if (!player) return;
    if (msg.type === 'move') {
      player.name=cleanName(msg.name||player.name);
      player.color=/^#[0-9a-f]{6}$/i.test(msg.color||'')?msg.color:player.color;
      player.x=safeNumber(msg.x,player.x); player.y=safeNumber(msg.y,player.y); player.z=safeNumber(msg.z,player.z);
      player.rotation=safeNumber(msg.rotation,player.rotation,-1000,1000);
      broadcast({type:'update',id:player.id,data:{type:'move',name:player.name,color:player.color,x:player.x,y:player.y,z:player.z,rotation:player.rotation}},ws);
    }
  });
  ws.on('close',()=>{const p=clients.get(ws);if(p){clients.delete(ws);broadcast({type:'player_left',id:p.id});}});
  ws.on('error',()=>{});
});
const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(ws.isAlive===false){ws.terminate();continue;}ws.isAlive=false;ws.ping();}},25000);
server.listen(PORT,'0.0.0.0',()=>console.log(`Last Isle server listening on ${PORT}`));
process.on('SIGTERM',()=>{clearInterval(heartbeat);for(const ws of wss.clients)ws.close(1001,'Server restarting');server.close(()=>process.exit(0));});
