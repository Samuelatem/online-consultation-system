import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/patients - list all patients
router.get('/', async (req, res) => {
  try {
    const patients = await prisma.patientProfile.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { id: 'asc' }
    });
    res.json(patients);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/patients/:id - get specific patient
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const patient = await prisma.patientProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        appointments: {
          include: {
            doctor: {
              include: {
                user: true
              }
            }
          },
          orderBy: { date: 'desc' }
        }
      }
    });
    if (!patient) return res.status(404).json({ error: 'Patient not found' });
    res.json(patient);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// PUT /api/patients/:id - update patient profile
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { age, gender, medicalNotes } = req.body || {};
  try {
    const patient = await prisma.patientProfile.update({
      where: { id },
      data: {
        age: age != null ? Number(age) : undefined,
        gender,
        medicalNotes
      }
    });
    res.json(patient);
  } catch (e) {
    if (String(e).includes('Record to update not found')) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/patients/:id/records - get medical records for a patient
router.get('/:id/records', async (req, res) => {
  const patientId = Number(req.params.id);
  try {
    // Get prescriptions as medical records
    const prescriptions = await prisma.prescription.findMany({
      where: { patientId },
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        appointment: {
          select: {
            id: true,
            date: true,
            reason: true
          }
        }
      },
      orderBy: { prescribedAt: 'desc' }
    });

    // Transform prescriptions into medical records format
    const records = prescriptions.map(prescription => ({
      id: prescription.id,
      type: 'prescription',
      title: prescription.medication,
      description: `${prescription.dosage} - ${prescription.frequency} for ${prescription.duration}`,
      date: prescription.prescribedAt,
      doctor: prescription.doctor?.name || 'Unknown Doctor',
      status: prescription.status,
      details: {
        medication: prescription.medication,
        dosage: prescription.dosage,
        frequency: prescription.frequency,
        duration: prescription.duration,
        instructions: prescription.instructions
      }
    }));

    res.json(records);
  } catch (e) {
    console.error('Error fetching medical records:', e);
    res.status(500).json({ error: String(e) });
  }
});

export default router;
