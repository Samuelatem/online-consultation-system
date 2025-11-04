import http from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';
import express from 'express';

dotenv.config();

const app = express();
app.use(cors());
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Track room membership counts
const roomMembers = new Map(); // roomId -> Set(socketId)

io.on('connection', (socket) => {
  socket.on('room:join', ({ roomId, user }) => {
    socket.join(roomId);

    if (!roomMembers.has(roomId)) roomMembers.set(roomId, new Set());
    const set = roomMembers.get(roomId);
    set.add(socket.id);

    // Notify room size and readiness when 2 participants present
    const size = set.size;
    io.to(roomId).emit('room:size', { size });
    if (size >= 2) io.to(roomId).emit('room:ready');

    // Attach user meta for relays
    socket.data.user = user || {};
  });

  // WebRTC signal relay
  socket.on('signal', ({ roomId, data }) => {
    socket.to(roomId).emit('signal', { data });
  });

  // Chat relay
  socket.on('chat:message', ({ roomId, message, from }) => {
    const ts = Date.now();
    socket.to(roomId).emit('chat:message', { message, from, ts });
  });

  socket.on('disconnecting', () => {
    for (const roomId of socket.rooms) {
      if (roomId === socket.id) continue;
      const set = roomMembers.get(roomId);
      if (set) {
        set.delete(socket.id);
        const size = set.size;
        io.to(roomId).emit('room:size', { size });
        if (size === 0) roomMembers.delete(roomId);
      }
    }
  });
});

const PORT = Number(process.env.SIGNALING_PORT || 3001);
server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Signaling server listening on http://localhost:${PORT}`);
});
