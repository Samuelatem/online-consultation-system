import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import authRouter from './routes/auth.js';
import doctorsRouter from './routes/doctors.js';
import patientsRouter from './routes/patients.js';
import appointmentsRouter from './routes/appointments.js';
import paymentsRouter from './routes/payments.js';
import messagesRouter from './routes/messages.js';
import aiRouter from './routes/ai.js';
import prescriptionRouter from './routes/prescriptionRoutes.js';
import notificationsRouter from './routes/notifications.js';
import adminRouter from './routes/admin.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
app.set('io', io);
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRouter);
app.use('/api/doctors', doctorsRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/ai', aiRouter);
app.use('/api/prescriptions', prescriptionRouter);

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch (e) {
    res.status(500).json({ status: 'error', error: String(e) });
  }
});

// Socket.IO connection handling
const PORT = process.env.PORT || 4000;
io.on('connection', (socket) => {
  console.log('✅ Socket connected:', socket.id);
  
  // Join appointment rooms and user rooms
  socket.on('join', ({ appointmentId, userId, userType }) => {
    if (appointmentId) {
      socket.join(`appointment:${appointmentId}`);
      console.log(`📍 User ${userId} (${userType}) joined appointment:${appointmentId}`);
    }
    if (userId) {
      socket.join(`user:${userId}`);
      console.log(`👤 User ${userId} joined personal room user:${userId}`);
    }
  });
  
  // Auto-join user room if userId is provided in handshake query
  const userId = socket.handshake.query.userId;
  if (userId) {
    socket.join(`user:${userId}`);
    console.log(`👤 User ${userId} auto-joined personal room on connection`);
  }

  // Video call signaling
  socket.on('room:join', ({ roomId, user }) => {
    console.log(`📹 User ${user?.name} joining video room:`, roomId);
    socket.join(`video:${roomId}`);
    
    // Get room size
    const room = io.sockets.adapter.rooms.get(`video:${roomId}`);
    const size = room ? room.size : 0;
    
    console.log(`👥 Video room ${roomId} size:`, size);
    
    // Notify all in room about size
    io.to(`video:${roomId}`).emit('room:size', { size });
    
    if (size >= 2) {
      io.to(`video:${roomId}`).emit('room:ready');
      console.log(`✅ Video room ${roomId} is ready`);
    }
  });

  // WebRTC signaling
  socket.on('signal', ({ roomId, data }) => {
    console.log(`📡 Forwarding WebRTC signal in room ${roomId}`);
    socket.to(`video:${roomId}`).emit('signal', { data });
  });

  // Video call chat
  socket.on('chat:message', ({ roomId, message, from }) => {
    console.log(`💬 Chat message in video room ${roomId} from ${from?.name}`);
    socket.to(`video:${roomId}`).emit('chat:message', { message, from, ts: Date.now() });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('❌ Socket disconnected:', socket.id);
  });
});

httpServer.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API server (with Socket.IO) running on http://localhost:${PORT}`);
});
