import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import MobileMoneyForm from '../components/Payment/MobileMoneyForm';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSocket } from '../contexts/SocketContext';

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [appointmentData, setAppointmentData] = useState(null);
  const { emit } = useSocket();

  useEffect(() => {
    // Get appointment data from navigation state or session storage
    const data = location.state?.appointmentData || 
                 JSON.parse(sessionStorage.getItem('pendingAppointment') || 'null');
    
    if (!data) {
      toast.error('No appointment data found');
      navigate('/find-doctors');
      return;
    }

    setAppointmentData(data);
  }, [location.state, navigate]);

  const handlePaymentSuccess = async (paymentResult) => {
    // Try creating the appointment in the API first
    let createdAppointment = null;
    let bookedAppointmentId = null;
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const payload = {
        doctorId: appointmentData.doctorId,
        patientId: appointmentData.patientId,
        // Use date string directly; backend converts to Date
        date: appointmentData.date,
        timeLabel: appointmentData.time,
        reason: appointmentData.reason,
        urgency: appointmentData.urgency,
        type: appointmentData.consultationType,
        status: 'pending' // Changed from 'confirmed' to 'pending'
      };

      const res = await fetch(`${base}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error('Failed to create appointment');
      createdAppointment = await res.json();
      bookedAppointmentId = createdAppointment?.id;

      // Notifications (best-effort) after appointment confirmed or saved locally
      try {
        const notificationPayload = {
          type: 'appointment_booked',
          title: 'New appointment booked',
          message: `${appointmentData.patientName} booked a ${appointmentData.consultationType} consultation on ${appointmentData.date} at ${appointmentData.time}.`,
          data: {
            doctorId: appointmentData.doctorId,
            patientId: appointmentData.patientId,
            patientName: appointmentData.patientName,
            appointmentId: bookedAppointmentId,
            date: appointmentData.date,
            time: appointmentData.time,
            consultationType: appointmentData.consultationType,
            amount: appointmentData.totalAmount,
          }
        };
        // Notify doctor
        fetch(`${base}/api/notifications/doctor/${appointmentData.doctorId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notificationPayload)
        }).catch(() => {});
        // Notify admin channel
        fetch(`${base}/api/notifications/admin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notificationPayload)
        }).catch(() => {});

        // Frontend fallback: emit socket events so doctors online get instant alert even if server isn't emitting
        try {
          // Emit for general booking notification
          emit && emit('appointment:booked', notificationPayload);
          
          // Emit specific pending appointment event for doctor dashboard
          emit && emit('appointment:pending', {
            id: bookedAppointmentId,
            doctorId: appointmentData.doctorId,
            patientName: appointmentData.patientName,
            date: appointmentData.date,
            time: appointmentData.time,
            reason: appointmentData.reason,
            consultationType: appointmentData.consultationType,
            consultationFee: appointmentData.consultationFee,
            status: 'pending'
          });
        } catch {}
      } catch {}

      // Persist payment row (best-effort)
      try {
        await fetch(`${base}/api/payments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appointmentId: createdAppointment?.id,
            userId: appointmentData.patientId,
            amountXAF: appointmentData.totalAmount,
            status: 'succeeded'
          })
        });
      } catch {}
    } catch (e) {
      // Fallback: store locally if API not available
      const confirmedAppointment = {
        ...appointmentData,
        id: Date.now(),
        status: 'confirmed',
        paymentId: paymentResult.id,
        paymentStatus: 'paid',
        createdAt: Date.now()
      };
      bookedAppointmentId = confirmedAppointment.id;
      const existingAppointments = JSON.parse(localStorage.getItem('appointments') || '[]');
      existingAppointments.push(confirmedAppointment);
      localStorage.setItem('appointments', JSON.stringify(existingAppointments));
    }

    // Clear pending appointment data
    sessionStorage.removeItem('pendingAppointment');

    // Navigate to success page
    navigate('/payment-success', {
      state: {
        paymentData: {
          ...appointmentData,
          totalAmount: appointmentData.totalAmount,
          paymentId: paymentResult.id,
          appointmentId: createdAppointment?.id
        }
      }
    });
  };

  const handlePaymentCancel = () => {
    navigate(-1); // Go back to previous page
  };

  if (!appointmentData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Appointment Details
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Appointment Summary */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Appointment Summary</h2>
            
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-gray-900">Doctor</h3>
                <p className="text-gray-600">{appointmentData.doctorName}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900">Date & Time</h3>
                <p className="text-gray-600">
                  {appointmentData.date} at {appointmentData.time}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900">Consultation Type</h3>
                <p className="text-gray-600 capitalize">{appointmentData.consultationType}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900">Urgency</h3>
                <p className="text-gray-600 capitalize">{appointmentData.urgency}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900">Reason for Visit</h3>
                <p className="text-gray-600">{appointmentData.reason}</p>
              </div>

              {appointmentData.symptoms && (
                <div>
                  <h3 className="font-semibold text-gray-900">Symptoms</h3>
                  <p className="text-gray-600">{appointmentData.symptoms}</p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t">
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Important Notes</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Please join the consultation 5 minutes early</li>
                  <li>• Ensure you have a stable internet connection</li>
                  <li>• Have your ID and insurance information ready</li>
                  <li>• You can reschedule up to 24 hours before the appointment</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Payment Form */}
          <div>
            <MobileMoneyForm
              appointmentData={{...appointmentData, userId: user?.id}}
              onSuccess={handlePaymentSuccess}
              onCancel={handlePaymentCancel}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
