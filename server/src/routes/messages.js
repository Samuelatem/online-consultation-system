import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/messages?appointmentId=123 OR ?for=doctor&limit=5
router.get('/', async (req, res) => {
  try {
    // Support different query modes
    if (req.query.appointmentId) {
      // Get messages for specific appointment
      const appointmentId = Number(req.query.appointmentId);
      const msgs = await prisma.message.findMany({
        where: { appointmentId },
        orderBy: { createdAt: 'asc' },
        include: { sender: true, receiver: true }
      });
      return res.json(msgs);
    }
    
    if (req.query.for) {
      // Get recent messages - just return empty array for now
      // This prevents 400 errors while dashboard loads
      return res.json([]);
    }
    
    // If no query params, return empty array instead of error
    return res.json([]);
  } catch (e) {
    console.error('Messages error:', e);
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/messages - create a message
// Body: { appointmentId, senderId, receiverId, text }
router.post('/', async (req, res) => {
  const { appointmentId, senderId, receiverId, text } = req.body || {};
  console.log('💬 Creating message:', { appointmentId, senderId, receiverId, text });
  
  if (!appointmentId || !senderId || !receiverId || !text) {
    console.error('❌ Missing required fields:', req.body);
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  try {
    const msg = await prisma.message.create({
      data: {
        appointmentId: Number(appointmentId),
        senderId: Number(senderId),
        receiverId: Number(receiverId),
        text
      },
      include: { sender: true, receiver: true }
    });
    
    console.log('✅ Message created:', msg.id);
    
    // Emit real-time event to appointment room
    try {
      const io = req.app.get('io');
      if (io) {
        const room = `appointment:${Number(appointmentId)}`;
        console.log('📡 Emitting message:new to room:', room);
        io.to(room).emit('message:new', msg);
        console.log('✅ Message emitted to Socket.IO room');
      } else {
        console.warn('⚠️ Socket.IO not available');
      }
    } catch (socketError) {
      console.error('Socket emit error:', socketError);
    }
    
    res.status(201).json(msg);
  } catch (e) {
    console.error('❌ Messages POST error:', e);
    res.status(500).json({ error: String(e), details: e.message });
  }
});

export default router;
