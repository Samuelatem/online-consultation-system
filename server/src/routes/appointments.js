import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/appointments - list all appointments with doctor/patient user info
router.get('/', async (req, res) => {
  try {
    const where = {};
    
    // Support querying by userId and role (easier for frontend)
    if (req.query.userId && req.query.role) {
      const userId = Number(req.query.userId);
      const role = req.query.role;
      
      if (role === 'doctor') {
        // Find doctor profile by userId
        const doctor = await prisma.doctorProfile.findFirst({
          where: { userId }
        });
        if (doctor) where.doctorId = doctor.id;
      } else if (role === 'patient') {
        // Find patient profile by userId
        const patient = await prisma.patientProfile.findFirst({
          where: { userId }
        });
        if (patient) where.patientId = patient.id;
      }
    }
    
    // Direct profile ID queries (legacy support)
    if (req.query.doctorId) where.doctorId = Number(req.query.doctorId);
    if (req.query.patientId) where.patientId = Number(req.query.patientId);
    if (req.query.status) where.status = req.query.status;

    const queryOptions = {
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } }
      }
    };

    // Add limit if specified
    if (req.query.limit) {
      queryOptions.take = Number(req.query.limit);
    }

    const apts = await prisma.appointment.findMany(queryOptions);
    res.json(apts);
  } catch (e) {
    console.error('Appointments error:', e);
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/appointments/:id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const apt = await prisma.appointment.findUnique({
      where: { id },
      include: { doctor: { include: { user: true } }, patient: { include: { user: true } } }
    });
    if (!apt) return res.status(404).json({ error: 'Appointment not found' });
    res.json(apt);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/appointments - create appointment
// Body: { doctorId, patientId, date, timeLabel, reason, urgency, type, status? }
router.post('/', async (req, res) => {
  const { doctorId, patientId, date, timeLabel, reason, urgency, type, status } = req.body || {};
  if (!doctorId || !patientId || !date || !timeLabel || !reason || !urgency || !type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const apt = await prisma.appointment.create({
      data: {
        doctorId: Number(doctorId),
        patientId: Number(patientId),
        date: new Date(date),
        timeLabel,
        reason,
        urgency,
        type,
        status: status || 'pending'
      },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } }
      }
    });
    
    // Emit real-time events to specific rooms
    try {
      const io = req.app.get('io');
      if (io) {
        // Notify doctor about new pending appointment
        io.to(`user:${apt.doctorId}`).emit('appointment:created', apt);
        io.to(`user:${apt.doctor.userId}`).emit('appointment:pending', apt);
        
        // Notify patient that appointment was created
        io.to(`user:${apt.patientId}`).emit('appointment:created', apt);
        io.to(`user:${apt.patient.userId}`).emit('appointment:booked', apt);
        
        // Emit to appointment room for real-time updates
        io.to(`appointment:${apt.id}`).emit('appointment:created', apt);
        
        console.log(`✅ Appointment ${apt.id} created - Notified doctor ${apt.doctor.userId} and patient ${apt.patient.userId}`);
      }
    } catch (err) {
      console.error('Socket emission error:', err);
    }
    
    res.status(201).json(apt);
  } catch (e) {
    console.error('Create appointment error:', e);
    res.status(500).json({ error: String(e) });
  }
});

// PUT /api/appointments/:id - update fields
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { date, timeLabel, reason, urgency, type, status, doctorId, patientId } = req.body || {};
  try {
    const apt = await prisma.appointment.update({
      where: { id },
      data: {
        date: date ? new Date(date) : undefined,
        timeLabel,
        reason,
        urgency,
        type,
        status,
        doctorId: doctorId != null ? Number(doctorId) : undefined,
        patientId: patientId != null ? Number(patientId) : undefined
      },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } }
      }
    });
    
    // Emit real-time events
    try {
      const io = req.app.get('io');
      if (io) {
        // Notify both patient and doctor
        io.to(`user:${apt.patient.userId}`).emit('appointment:updated', apt);
        io.to(`user:${apt.doctor.userId}`).emit('appointment:updated', apt);
        io.to(`appointment:${apt.id}`).emit('appointment:updated', apt);
        
        // If date/time changed, emit rescheduled event
        if (date || timeLabel) {
          io.to(`user:${apt.patient.userId}`).emit('appointment:rescheduled', apt);
        }
        
        console.log(`✅ Appointment ${apt.id} updated - Notified patient ${apt.patient.userId} and doctor ${apt.doctor.userId}`);
      }
    } catch (err) {
      console.error('Socket emission error:', err);
    }
    
    res.json(apt);
  } catch (e) {
    if (String(e).includes('Record to update not found')) return res.status(404).json({ error: 'Appointment not found' });
    res.status(500).json({ error: String(e) });
  }
});

// PATCH /api/appointments/:id/status - quick status update
router.patch('/:id/status', async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ error: 'Missing status' });
  try {
    const apt = await prisma.appointment.update({ 
      where: { id }, 
      data: { status },
      include: {
        doctor: { include: { user: true } },
        patient: { include: { user: true } }
      }
    });
    
    // Emit real-time events to notify all parties
    try {
      const io = req.app.get('io');
      if (io) {
        // Notify patient about status change
        io.to(`user:${apt.patient.userId}`).emit('appointment:statusChanged', apt);
        
        // Notify doctor about status change
        io.to(`user:${apt.doctor.userId}`).emit('appointment:statusChanged', apt);
        
        // Emit specific status events for better handling
        if (status === 'confirmed') {
          io.to(`user:${apt.patient.userId}`).emit('appointment:approved', apt);
          io.to(`user:${apt.patient.userId}`).emit('appointment:approve', apt);
        } else if (status === 'rejected' || status === 'cancelled') {
          io.to(`user:${apt.patient.userId}`).emit('appointment:rejected', apt);
          io.to(`user:${apt.patient.userId}`).emit('appointment:reject', apt);
        }
        
        // Emit to appointment room
        io.to(`appointment:${apt.id}`).emit('appointment:statusChanged', apt);
        
        console.log(`✅ Appointment ${apt.id} status changed to ${status} - Notified patient ${apt.patient.userId} and doctor ${apt.doctor.userId}`);
      }
    } catch (err) {
      console.error('Socket emission error:', err);
    }
    
    res.json(apt);
  } catch (e) {
    if (String(e).includes('Record to update not found')) return res.status(404).json({ error: 'Appointment not found' });
    res.status(500).json({ error: String(e) });
  }
});

// DELETE /api/appointments/:id
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await prisma.appointment.delete({ where: { id } });
    res.json({ ok: true });
  } catch (e) {
    if (String(e).includes('Record to delete does not exist')) return res.status(404).json({ error: 'Appointment not found' });
    res.status(500).json({ error: String(e) });
  }
});

export default router;
