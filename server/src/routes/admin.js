import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/admin/stats - Dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const totalDoctors = await prisma.doctorProfile.count();
    const totalPatients = await prisma.patientProfile.count();
    const totalAppointments = await prisma.appointment.count();
    const totalRevenue = await prisma.payment.aggregate({
      _sum: { amountXAF: true },
      where: { status: 'succeeded' }
    });

    res.json({
      totalDoctors,
      totalPatients,
      totalAppointments,
      totalRevenue: totalRevenue._sum.amountXAF || 0
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/admin/appointments - All appointments
router.get('/appointments', async (req, res) => {
  try {
    const appointments = await prisma.appointment.findMany({
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(appointments);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// PATCH /api/admin/appointments/:id/status
router.patch('/appointments/:id/status', async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  
  if (!status) return res.status(400).json({ error: 'Missing status' });
  
  try {
    const apt = await prisma.appointment.update({ 
      where: { id }, 
      data: { status } 
    });
    res.json(apt);
  } catch (e) {
    if (String(e).includes('Record to update not found')) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/admin/doctors - All doctors
router.get('/doctors', async (req, res) => {
  try {
    const doctors = await prisma.doctorProfile.findMany({
      include: { user: true }
    });
    res.json(doctors);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/admin/patients - All patients
router.get('/patients', async (req, res) => {
  try {
    const patients = await prisma.patientProfile.findMany({
      include: { user: true }
    });
    res.json(patients);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
