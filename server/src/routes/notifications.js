import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/notifications/patient/:patientId
router.get('/patient/:patientId', async (req, res) => {
  try {
    const patientId = Number(req.params.patientId);
    
    // First check if patient exists
    const patient = await prisma.patientProfile.findUnique({
      where: { id: patientId }
    });

    if (!patient) {
      return res.json([]); // Return empty array if patient doesn't exist yet
    }
    
    // Get appointments for this patient with status changes
    const appointments = await prisma.appointment.findMany({
      where: { patientId },
      include: {
        doctor: { include: { user: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    // Transform appointments into notifications
    const notifications = appointments
      .filter(apt => apt.status !== 'pending')
      .map(apt => ({
        id: `apt-${apt.id}`,
        type: apt.status === 'confirmed' ? 'approved' : apt.status === 'cancelled' ? 'rejected' : 'updated',
        title: `Appointment ${apt.status}`,
        message: `Your appointment with Dr. ${apt.doctor?.user?.name || 'Doctor'} on ${new Date(apt.date).toLocaleDateString()} at ${apt.timeLabel} has been ${apt.status}.`,
        timestamp: apt.createdAt,
        appointmentId: apt.id,
        read: false
      }));

    res.json(notifications);
  } catch (e) {
    console.error('Notifications error:', e);
    res.status(500).json({ error: String(e), message: 'Failed to fetch notifications' });
  }
});

// GET /api/notifications/doctor/:doctorId
router.get('/doctor/:doctorId', async (req, res) => {
  try {
    const doctorId = Number(req.params.doctorId);
    
    // Get pending appointments for this doctor
    const appointments = await prisma.appointment.findMany({
      where: { 
        doctorId,
        status: 'pending'
      },
      include: {
        patient: { include: { user: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    const notifications = appointments.map(apt => ({
      id: `apt-${apt.id}`,
      type: 'new_appointment',
      title: 'New Appointment Request',
      message: `${apt.patient?.user?.name || 'Patient'} has requested an appointment for ${new Date(apt.date).toLocaleDateString()} at ${apt.timeLabel}.`,
      timestamp: apt.createdAt,
      appointmentId: apt.id,
      read: false
    }));

    res.json(notifications);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/notifications/doctor/:doctorId
router.post('/doctor/:doctorId', async (req, res) => {
  // This is a placeholder for creating notifications
  // In a real app, you'd store these in a notifications table
  res.json({ success: true });
});

// POST /api/notifications/admin
router.post('/admin', async (req, res) => {
  // This is a placeholder for admin notifications
  res.json({ success: true });
});

export default router;
