import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/payments (optional filters by userId or appointmentId)
router.get('/', async (req, res) => {
  try {
    const where = {};
    if (req.query.userId) where.userId = Number(req.query.userId);
    if (req.query.appointmentId) where.appointmentId = Number(req.query.appointmentId);

    const pays = await prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { appointment: true, user: true }
    });
    res.json(pays);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/payments - create a payment row in XAF
// Body: { appointmentId, userId, amountXAF, status }
router.post('/', async (req, res) => {
  const { appointmentId, userId, amountXAF, status } = req.body || {};
  if (!appointmentId || !userId || amountXAF == null || !status) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const p = await prisma.payment.create({
      data: {
        appointmentId: Number(appointmentId),
        userId: Number(userId),
        amountXAF: Number(amountXAF),
        status
      }
    });
    res.status(201).json(p);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// PUT /api/payments/:id - update payment status
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  
  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }
  
  try {
    const payment = await prisma.payment.update({
      where: { id },
      data: { status }
    });
    res.json(payment);
  } catch (e) {
    if (String(e).includes('Record to update not found')) {
      return res.status(404).json({ error: 'Payment not found' });
    }
    res.status(500).json({ error: String(e) });
  }
});

export default router;
