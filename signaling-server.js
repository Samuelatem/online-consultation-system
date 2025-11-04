// Simple Socket.IO signaling server for WebRTC
// Start with: npm run signal

import http from 'http';
import { Server } from 'socket.io';

const PORT = process.env.SIGNALING_PORT || 3001;

const httpServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('MedConsult signaling server running');
});

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// roomId -> Set of socket ids
const rooms = new Map();

io.on('connection', (socket) => {
  socket.on('room:join', ({ roomId, user }) => {
    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.user = user;

    if (!rooms.has(roomId)) rooms.set(roomId, new Set());
    rooms.get(roomId).add(socket.id);

    const size = rooms.get(roomId).size;
    io.to(roomId).emit('room:size', { size });

    // If at least 2 participants, notify ready
    if (size >= 2) {
      io.to(roomId).emit('room:ready');
    }
  });

  socket.on('signal', ({ roomId, data }) => {
    // Relay WebRTC signaling data to others in the room
    socket.to(roomId).emit('signal', { from: socket.id, data });
  });

  socket.on('chat:message', ({ roomId, message }) => {
    io.to(roomId).emit('chat:message', { from: socket.data.user, message, ts: Date.now() });
  });

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    if (roomId && rooms.has(roomId)) {
      const set = rooms.get(roomId);
      set.delete(socket.id);
      if (set.size === 0) rooms.delete(roomId);
      else io.to(roomId).emit('room:size', { size: set.size });
    }
  });
});

httpServer.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Signaling server listening on http://localhost:${PORT}`);
});
