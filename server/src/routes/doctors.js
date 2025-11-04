import express from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/doctors - list all doctors with user info
router.get('/', async (_req, res) => {
  try {
    const doctors = await prisma.doctorProfile.findMany({ include: { user: true } });
    res.json(doctors);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/doctors/:id - get doctor by id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const doctor = await prisma.doctorProfile.findUnique({ where: { id }, include: { user: true } });
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });
    res.json(doctor);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/doctors - create doctor (and user)
// Body: { email, passwordHash, name, specialty, consultationFee, rating?, reviewCount?, experienceYears?, languages, education, about }
router.post('/', async (req, res) => {
  const { email, passwordHash, name, specialty, consultationFee, rating, reviewCount, experienceYears, languages, education, about } = req.body || {};
  if (!email || !passwordHash || !name || !specialty || consultationFee == null) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { email, passwordHash, name, role: 'doctor' } });
      const doctor = await tx.doctorProfile.create({
        data: {
          userId: user.id,
          specialty,
          consultationFee: Number(consultationFee),
          rating: rating != null ? Number(rating) : 0,
          reviewCount: reviewCount != null ? Number(reviewCount) : 0,
          experienceYears: experienceYears != null ? Number(experienceYears) : 0,
          languages: languages || 'English,French',
          education: education || '',
          about: about || ''
        },
        include: { user: true }
      });
      return doctor;
    });
    res.status(201).json(created);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// PUT /api/doctors/:id - update doctor profile and optional user name/email
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, email, specialty, consultationFee, rating, reviewCount, experienceYears, languages, education, about } = req.body || {};
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const doctor = await tx.doctorProfile.findUnique({ where: { id } });
      if (!doctor) throw new Error('Doctor not found');

      const profile = await tx.doctorProfile.update({
        where: { id },
        data: {
          specialty: specialty ?? doctor.specialty,
          consultationFee: consultationFee != null ? Number(consultationFee) : doctor.consultationFee,
          rating: rating != null ? Number(rating) : doctor.rating,
          reviewCount: reviewCount != null ? Number(reviewCount) : doctor.reviewCount,
          experienceYears: experienceYears != null ? Number(experienceYears) : doctor.experienceYears,
          languages: languages ?? doctor.languages,
          education: education ?? doctor.education,
          about: about ?? doctor.about
        },
        include: { user: true }
      });

      if (name || email) {
        const user = await tx.user.update({
          where: { id: profile.userId },
          data: { name: name ?? profile.user.name, email: email ?? profile.user.email }
        });
        profile.user = user;
      }

      return profile;
    });
    res.json(updated);
  } catch (e) {
    if (String(e).includes('Doctor not found')) return res.status(404).json({ error: 'Doctor not found' });
    res.status(500).json({ error: String(e) });
  }
});

// DELETE /api/doctors/:id - delete doctor and user
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const doctor = await prisma.doctorProfile.findUnique({ where: { id } });
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });

    await prisma.$transaction(async (tx) => {
      await tx.doctorProfile.delete({ where: { id } });
      await tx.user.delete({ where: { id: doctor.userId } });
    });
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export default router;
