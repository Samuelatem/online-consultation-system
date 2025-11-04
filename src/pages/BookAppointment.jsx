import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Calendar, 
  Clock, 
  User, 
  CheckCircle,
  ArrowLeft,
  CreditCard,
  Clock3
} from 'lucide-react';
import toast from 'react-hot-toast';

const bookingSchema = z.object({
  date: z.string().min(1, 'Please select a date'),
  time: z.string().min(1, 'Please select a time'),
  reason: z.string().min(10, 'Please provide a detailed reason (minimum 10 characters)'),
  symptoms: z.string().optional(),
  urgency: z.enum(['routine', 'urgent', 'emergency']),
  consultationType: z.enum(['video', 'phone', 'chat'])
});

const BookAppointment = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const platformFeeAmount = 1000; // FCFA platform fee displayed in UI
  const [selectedDate, setSelectedDate] = useState('');
  
  // Generate time slots (9:00 AM to 5:00 PM in 30-minute intervals)
  const generateTimeSlots = () => {
    const slots = [];
    const startHour = 9; // 9 AM
    const endHour = 17; // 5 PM
    
    for (let hour = startHour; hour <= endHour; hour++) {
      // Only add full hours (e.g., 9:00, 10:00, etc.)
      if (hour < endHour) {
        slots.push({
          time: `${hour.toString().padStart(2, '0')}:00`,
          display: `${hour}:00 AM`
        });
      }
    }
    
    return slots;
  };
  
  // Update available slots when date changes
  useEffect(() => {
    if (selectedDate) {
      // In a real app, you would fetch available slots from the API
      // For now, we'll use the generated slots
      setAvailableSlots(generateTimeSlots());
    }
  }, [selectedDate]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      urgency: 'routine',
      consultationType: 'video'
    }
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    const loadDoctor = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const res = await fetch(`${base}/api/doctors/${doctorId}`);
        if (!res.ok) throw new Error('Doctor not found');
        const doc = await res.json();
        setDoctor({
          id: doc.id,
          name: doc.user?.name || 'Doctor',
          specialty: doc.specialty,
          consultationFee: doc.consultationFee,
          experience: `${doc.experienceYears} years`,
          languages: doc.languages ? doc.languages.split(',') : ['English', 'French']
        });
      } catch {
        navigate('/find-doctors');
      }
    };
    loadDoctor();
  }, [doctorId, isAuthenticated, navigate]);

  

  const onSubmit = async (data) => {
    setIsLoading(true);
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // First, find the patient profile ID
      const patientsRes = await fetch(`${base}/api/patients`);
      const patients = await patientsRes.json();
      const patientProfile = patients.find(p => p.userId === user?.id);
      
      if (!patientProfile) {
        toast.error('Patient profile not found. Please contact support.');
        setIsLoading(false);
        return;
      }

      // Create appointment in database
      const appointmentPayload = {
        doctorId: parseInt(doctorId),
        patientId: patientProfile.id,
        date: data.date,
        timeLabel: data.time,
        reason: data.reason,
        urgency: data.urgency,
        type: data.consultationType,
        status: 'pending'
      };

      const res = await fetch(`${base}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appointmentPayload)
      });

      if (!res.ok) throw new Error('Failed to create appointment');
      
      const appointment = await res.json();

      // Create payment record
      const platformFee = 1000;
      const paymentPayload = {
        appointmentId: appointment.id,
        userId: user?.id,
        amountXAF: doctor.consultationFee + platformFee,
        status: 'pending'
      };

      await fetch(`${base}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentPayload)
      });

      toast.success('Appointment booked successfully!');
      navigate('/appointments');
    } catch (error) {
      console.error('Booking error:', error);
      toast.error('Failed to book appointment. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!doctor) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/find-doctors')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to doctors
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Book Appointment</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Doctor Info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sticky top-8">
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="h-10 w-10 text-blue-600" />
                </div>
                <div className="mb-2">
                  <h2 className="text-xl font-semibold text-gray-900 text-center">{doctor.name}</h2>
                </div>
                <p className="text-blue-600 font-medium">{doctor.specialty}</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Experience</span>
                  <span className="font-medium">{doctor.experience}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Languages</span>
                  <span className="font-medium text-sm">{doctor.languages.join(', ')}</span>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between text-lg">
                    <span className="text-gray-900 font-medium">Consultation Fee</span>
                    <div className="flex items-center">
                      <span className="font-bold text-gray-900">{doctor.consultationFee} FCFA</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Booking Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {/* Date Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Calendar className="inline-block h-4 w-4 mr-1 text-blue-600" />
                    Select Date
                  </label>
                  <input
                    {...register('date')}
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                  {errors.date && <p className="mt-2 text-sm text-red-600">{errors.date.message}</p>}
                </div>

                {/* Time Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Clock3 className="inline-block h-4 w-4 mr-1 text-blue-600" />
                    Select Time Slot
                  </label>
                  {!selectedDate ? (
                    <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-md border border-gray-200">
                      Please select a date first to see available time slots
                    </div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {availableSlots.map((slot, index) => (
                        <label 
                          key={index} 
                          className={`flex items-center justify-center p-3 border rounded-md cursor-pointer hover:bg-blue-50 ${
                            watch('time') === slot.time 
                              ? 'bg-blue-50 border-blue-500' 
                              : 'border-gray-300'
                          }`}
                        >
                          <input
                            type="radio"
                            {...register('time', { required: 'Please select a time slot' })}
                            value={slot.time}
                            className="sr-only"
                          />
                          <span className="text-sm font-medium">{slot.display}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-md border border-gray-200">
                      No available time slots for the selected date
                    </div>
                  )}
                  {errors.time && <p className="mt-2 text-sm text-red-600">{errors.time.message}</p>}
                </div>

                {/* Consultation Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Consultation Type
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'video', label: 'Video Call', icon: '📹' },
                      { value: 'phone', label: 'Phone Call', icon: '📞' },
                      { value: 'chat', label: 'Text Chat', icon: '💬' }
                    ].map((type) => (
                      <label key={type.value} className="relative">
                        <input
                          {...register('consultationType')}
                          type="radio"
                          value={type.value}
                          className="sr-only"
                        />
                        <div className="border border-gray-300 rounded-md p-3 text-center cursor-pointer hover:bg-gray-50 peer-checked:bg-blue-50 peer-checked:border-blue-500">
                          <div className="text-2xl mb-1">{type.icon}</div>
                          <span className="text-sm font-medium">{type.label}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Urgency */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Urgency Level
                  </label>
                  <select
                    {...register('urgency')}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="routine">Routine (within a week)</option>
                    <option value="urgent">Urgent (within 24 hours)</option>
                    <option value="emergency">Emergency (immediate attention)</option>
                  </select>
                </div>

                {/* Reason */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reason for Consultation *
                  </label>
                  <textarea
                    {...register('reason')}
                    rows={4}
                    placeholder="Please describe your main concern or reason for this consultation..."
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                  {errors.reason && (
                    <p className="mt-2 text-sm text-red-600">{errors.reason.message}</p>
                  )}
                </div>

                {/* Symptoms */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Symptoms (Optional)
                  </label>
                  <textarea
                    {...register('symptoms')}
                    rows={3}
                    placeholder="Describe any symptoms you're currently experiencing..."
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                {/* Payment Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Consultation Fee</span>
                    <span className="font-semibold">{doctor.consultationFee} FCFA</span>
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Platform Fee</span>
                    <span className="font-semibold">{platformFeeAmount} FCFA</span>
                  </div>
                  <div className="border-t pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-semibold">Total</span>
                      <span className="text-lg font-bold text-blue-600">
                        {doctor.consultationFee + platformFeeAmount} FCFA
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  ) : (
                    <CreditCard className="h-5 w-5 mr-2" />
                  )}
                  {isLoading ? 'Booking...' : 'Book & Pay'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;
