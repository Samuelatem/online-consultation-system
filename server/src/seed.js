import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database with Cameroonian sample data...');

  // Clear existing
  await prisma.prescription.deleteMany();
  await prisma.message.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.doctorProfile.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.user.deleteMany();

  // Hash password for all users (password: "password123")
  const passwordHash = await bcrypt.hash('password123', 10);

  // Create Admin
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@medconsult.cm',
      passwordHash,
      name: 'System Administrator',
      role: 'admin'
    }
  });

  // Create Doctors
  const doctorUser1 = await prisma.user.create({
    data: {
      email: 'alain.mbarga@medconsult.cm',
      passwordHash,
      name: 'Dr. Alain Mbarga',
      role: 'doctor'
    }
  });
  const doctorUser2 = await prisma.user.create({
    data: {
      email: 'amina.njoya@medconsult.cm',
      passwordHash,
      name: 'Dr. Amina Njoya',
      role: 'doctor'
    }
  });
  const doctorUser3 = await prisma.user.create({
    data: {
      email: 'pierre.ekoko@medconsult.cm',
      passwordHash,
      name: 'Dr. Pierre Ekoko',
      role: 'doctor'
    }
  });
  const doctorUser4 = await prisma.user.create({
    data: {
      email: 'marie.fouda@medconsult.cm',
      passwordHash,
      name: 'Dr. Marie Fouda',
      role: 'doctor'
    }
  });
  const doctorUser5 = await prisma.user.create({
    data: {
      email: 'samuel.talla@medconsult.cm',
      passwordHash,
      name: 'Dr. Samuel Talla',
      role: 'doctor'
    }
  });

  // Create Patients
  const patientUser1 = await prisma.user.create({
    data: {
      email: 'joseph.ndi@example.cm',
      passwordHash,
      name: 'Joseph Ndi',
      role: 'patient'
    }
  });
  const patientUser2 = await prisma.user.create({
    data: {
      email: 'grace.biya@example.cm',
      passwordHash,
      name: 'Grace Biya',
      role: 'patient'
    }
  });
  const patientUser3 = await prisma.user.create({
    data: {
      email: 'thomas.ngono@example.cm',
      passwordHash,
      name: 'Thomas Ngono',
      role: 'patient'
    }
  });
  const patientUser4 = await prisma.user.create({
    data: {
      email: 'charlotte.kamdem@example.cm',
      passwordHash,
      name: 'Charlotte Kamdem',
      role: 'patient'
    }
  });
  const patientUser5 = await prisma.user.create({
    data: {
      email: 'emmanuel.bassong@example.cm',
      passwordHash,
      name: 'Emmanuel Bassong',
      role: 'patient'
    }
  });

  // Doctor profiles
  const doc1 = await prisma.doctorProfile.create({
    data: {
      userId: doctorUser1.id,
      specialty: 'Cardiology',
      consultationFee: 15000,
      rating: 4.9,
      reviewCount: 127,
      experienceYears: 15,
      languages: 'English,French',
      education: 'University of Yaoundé I – Faculty of Medicine',
      about: 'Specialized in cardiovascular diseases with extensive experience in interventional cardiology.'
    }
  });
  const doc2 = await prisma.doctorProfile.create({
    data: {
      userId: doctorUser2.id,
      specialty: 'General Medicine',
      consultationFee: 12000,
      rating: 4.8,
      reviewCount: 89,
      experienceYears: 12,
      languages: 'English,French',
      education: 'University of Buea – Faculty of Health Sciences',
      about: 'Primary care physician with focus on preventive medicine and chronic disease management.'
    }
  });
  const doc3 = await prisma.doctorProfile.create({
    data: {
      userId: doctorUser3.id,
      specialty: 'Pediatrics',
      consultationFee: 10000,
      rating: 4.7,
      reviewCount: 64,
      experienceYears: 10,
      languages: 'English,French',
      education: 'University of Douala – Faculty of Medicine',
      about: 'Pediatrician specializing in child healthcare and development.'
    }
  });
  const doc4 = await prisma.doctorProfile.create({
    data: {
      userId: doctorUser4.id,
      specialty: 'Dermatology',
      consultationFee: 13000,
      rating: 4.6,
      reviewCount: 52,
      experienceYears: 8,
      languages: 'English,French',
      education: 'University of Yaoundé I – Faculty of Medicine',
      about: 'Dermatologist with expertise in skin conditions and cosmetic treatments.'
    }
  });
  const doc5 = await prisma.doctorProfile.create({
    data: {
      userId: doctorUser5.id,
      specialty: 'Orthopedics',
      consultationFee: 14000,
      rating: 4.8,
      reviewCount: 75,
      experienceYears: 13,
      languages: 'English,French',
      education: 'University of Buea – Faculty of Health Sciences',
      about: 'Orthopedic surgeon specializing in bone and joint treatments.'
    }
  });

  // Patient profiles
  const pat1 = await prisma.patientProfile.create({
    data: {
      userId: patientUser1.id,
      age: 34,
      gender: 'Male',
      medicalNotes: 'No known allergies. History of hypertension.'
    }
  });
  const pat2 = await prisma.patientProfile.create({
    data: {
      userId: patientUser2.id,
      age: 28,
      gender: 'Female',
      medicalNotes: 'Allergic to penicillin.'
    }
  });
  const pat3 = await prisma.patientProfile.create({
    data: {
      userId: patientUser3.id,
      age: 45,
      gender: 'Male',
      medicalNotes: 'Diabetic. Takes insulin daily.'
    }
  });
  const pat4 = await prisma.patientProfile.create({
    data: {
      userId: patientUser4.id,
      age: 31,
      gender: 'Female',
      medicalNotes: 'No medical history.'
    }
  });
  const pat5 = await prisma.patientProfile.create({
    data: {
      userId: patientUser5.id,
      age: 52,
      gender: 'Male',
      medicalNotes: 'History of heart disease. Regular checkups required.'
    }
  });

  // Appointments
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const apt1 = await prisma.appointment.create({
    data: {
      doctorId: doc1.id,
      patientId: pat1.id,
      date: today,
      timeLabel: '10:00 AM',
      reason: 'Follow-up consultation for hypertension',
      urgency: 'routine',
      type: 'video',
      status: 'confirmed'
    }
  });
  const apt2 = await prisma.appointment.create({
    data: {
      doctorId: doc2.id,
      patientId: pat2.id,
      date: tomorrow,
      timeLabel: '2:00 PM',
      reason: 'General checkup',
      urgency: 'routine',
      type: 'video',
      status: 'pending'
    }
  });
  const apt3 = await prisma.appointment.create({
    data: {
      doctorId: doc3.id,
      patientId: pat3.id,
      date: nextWeek,
      timeLabel: '11:30 AM',
      reason: 'Diabetes management consultation',
      urgency: 'medium',
      type: 'video',
      status: 'confirmed'
    }
  });
  const apt4 = await prisma.appointment.create({
    data: {
      doctorId: doc4.id,
      patientId: pat4.id,
      date: tomorrow,
      timeLabel: '9:00 AM',
      reason: 'Skin condition consultation',
      urgency: 'routine',
      type: 'video',
      status: 'confirmed'
    }
  });

  // Payments
  await prisma.payment.create({
    data: {
      appointmentId: apt1.id,
      userId: patientUser1.id,
      amountXAF: 15000,
      status: 'succeeded'
    }
  });
  await prisma.payment.create({
    data: {
      appointmentId: apt3.id,
      userId: patientUser3.id,
      amountXAF: 10000,
      status: 'succeeded'
    }
  });
  await prisma.payment.create({
    data: {
      appointmentId: apt4.id,
      userId: patientUser4.id,
      amountXAF: 13000,
      status: 'succeeded'
    }
  });

  // Messages
  await prisma.message.create({
    data: {
      appointmentId: apt1.id,
      senderId: patientUser1.id,
      receiverId: doctorUser1.id,
      text: 'Hello Dr. Mbarga, I have been taking my medication as prescribed.'
    }
  });
  await prisma.message.create({
    data: {
      appointmentId: apt1.id,
      senderId: doctorUser1.id,
      receiverId: patientUser1.id,
      text: 'That is great to hear, Joseph. Keep up the good work!'
    }
  });

  // Prescriptions
  await prisma.prescription.create({
    data: {
      medication: 'Amlodipine 5mg',
      dosage: '1 tablet',
      frequency: 'Once daily',
      duration: '30 days',
      instructions: 'Take in the morning with food',
      status: 'active',
      doctorId: doctorUser1.id,
      patientId: patientUser1.id,
      appointmentId: apt1.id
    }
  });

  console.log('Seed completed successfully!');
  console.log('');
  console.log('Sample Login Credentials:');
  console.log('-------------------------');
  console.log('Admin: admin@medconsult.cm / password123');
  console.log('Doctor: alain.mbarga@medconsult.cm / password123');
  console.log('Patient: joseph.ndi@example.cm / password123');
  console.log('');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
