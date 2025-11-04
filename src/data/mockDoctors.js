// Mock data for doctors - in a real app, this would come from an API
export const mockDoctors = [
  {
    id: 1,
    name: 'Dr. Alain Mbarga',
    specialty: 'Cardiology',
    rating: 4.9,
    reviewCount: 127,
    experience: '15 years',
    consultationFee: 15000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'University of Yaoundé I – Faculty of Medicine',
    about: 'Specialized in cardiovascular diseases with extensive experience in interventional cardiology.',
    availability: {
      monday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      tuesday: ['09:00', '10:00', '11:00', '14:00', '15:00'],
      wednesday: ['09:00', '10:00', '14:00', '15:00', '16:00'],
      thursday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
      friday: ['09:00', '10:00', '11:00', '14:00', '15:00'],
      saturday: ['10:00', '11:00', '14:00'],
      sunday: []
    }
  },
  {
    id: 2,
    name: 'Dr. Amina Njoya',
    specialty: 'General Medicine',
    rating: 4.8,
    reviewCount: 89,
    experience: '12 years',
    consultationFee: 12000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'University of Buea – Faculty of Health Sciences',
    about: 'Primary care physician with focus on preventive medicine and chronic disease management.',
    availability: {
      monday: ['08:00', '09:00', '10:00', '13:00', '14:00', '15:00'],
      tuesday: ['08:00', '09:00', '10:00', '13:00', '14:00', '15:00'],
      wednesday: ['08:00', '09:00', '10:00', '13:00', '14:00'],
      thursday: ['08:00', '09:00', '10:00', '13:00', '14:00', '15:00'],
      friday: ['08:00', '09:00', '10:00', '13:00', '14:00'],
      saturday: ['09:00', '10:00', '11:00'],
      sunday: []
    }
  },
  {
    id: 3,
    name: 'Dr. Clarisse Abena',
    specialty: 'Dermatology',
    rating: 4.9,
    reviewCount: 156,
    experience: '10 years',
    consultationFee: 18000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'Université de Douala – Faculté de Médecine',
    about: 'Board-certified dermatologist specializing in medical and cosmetic dermatology.',
    availability: {
      monday: ['10:00', '11:00', '14:00', '15:00', '16:00'],
      tuesday: ['10:00', '11:00', '14:00', '15:00', '16:00'],
      wednesday: ['10:00', '11:00', '14:00', '15:00'],
      thursday: ['10:00', '11:00', '14:00', '15:00', '16:00'],
      friday: ['10:00', '11:00', '14:00', '15:00'],
      saturday: [],
      sunday: []
    }
  },
  {
    id: 4,
    name: 'Dr. Dieudonné Nfor',
    specialty: 'Pediatrics',
    rating: 4.7,
    reviewCount: 203,
    experience: '18 years',
    consultationFee: 14000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'Catholic University of Central Africa – Faculty of Medicine',
    about: 'Pediatrician with expertise in child development and adolescent medicine.',
    availability: {
      monday: ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00'],
      tuesday: ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00'],
      wednesday: ['08:00', '09:00', '10:00', '11:00', '13:00'],
      thursday: ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00'],
      friday: ['08:00', '09:00', '10:00', '11:00', '13:00'],
      saturday: ['09:00', '10:00', '11:00'],
      sunday: []
    }
  },
  {
    id: 5,
    name: 'Dr. Brenda Nanfack',
    specialty: 'Mental Health',
    rating: 4.8,
    reviewCount: 94,
    experience: '8 years',
    consultationFee: 16000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'University of Yaoundé I – Faculty of Medicine',
    about: 'Licensed psychiatrist specializing in anxiety, depression, and cognitive behavioral therapy.',
    availability: {
      monday: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'],
      tuesday: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'],
      wednesday: ['09:00', '10:00', '11:00', '15:00', '16:00'],
      thursday: ['09:00', '10:00', '11:00', '15:00', '16:00', '17:00'],
      friday: ['09:00', '10:00', '11:00', '15:00', '16:00'],
      saturday: [],
      sunday: []
    }
  },
  {
    id: 6,
    name: 'Dr. Samuel Tchameni',
    specialty: 'Orthopedics',
    rating: 4.6,
    reviewCount: 78,
    experience: '14 years',
    consultationFee: 20000,
    avatar: null,
    verified: true,
    languages: ['English', 'French'],
    education: 'Université de Dschang – Sciences de la Santé',
    about: 'Orthopedic surgeon specializing in sports medicine and joint replacement.',
    availability: {
      monday: ['07:00', '08:00', '13:00', '14:00', '15:00'],
      tuesday: ['07:00', '08:00', '13:00', '14:00', '15:00'],
      wednesday: ['07:00', '08:00', '13:00', '14:00'],
      thursday: ['07:00', '08:00', '13:00', '14:00', '15:00'],
      friday: ['07:00', '08:00', '13:00', '14:00'],
      saturday: ['08:00', '09:00', '10:00'],
      sunday: []
    }
  }
];

export const specialties = [
  'All Specialties',
  'General Medicine',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Mental Health',
  'Orthopedics',
  'Gynecology',
  'Neurology',
  'Oncology',
  'Endocrinology'
];

export const languages = [
  'All Languages',
  'English',
  'Spanish',
  'French',
  'Mandarin',
  'Korean',
  'Arabic',
  'Portuguese'
];
