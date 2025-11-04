import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  Clock, 
  User, 
  Video, 
  Phone, 
  MessageCircle,
  CheckCircle,
  XCircle,
  AlertCircle,
  Plus,
  Filter
} from 'lucide-react';
import { mockDoctors } from '../data/mockDoctors';
import { formatFCFA } from '../utils/format';

const Appointments = () => {
  const { user, isDoctor, isPatient } = useAuth();
  const { on, off } = useSocket();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  // Load appointments from API, fallback to localStorage if API fails
  const { data: appointments = [], isLoading, isError, error } = useQuery({
    queryKey: ['appointments', user?.id, isDoctor ? 'doctor' : 'patient'],
    enabled: !!user?.id,
    queryFn: async () => {
      console.log('Fetching appointments for user:', user.id, 'role:', isDoctor ? 'doctor' : 'patient');
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const role = isDoctor ? 'doctor' : 'patient';
      const url = `${base}/api/appointments?userId=${user.id}&role=${role}`;
      console.log('Fetching from:', url);
      
      const res = await fetch(url);
      if (!res.ok) {
        console.error('API error:', res.status, res.statusText);
        throw new Error('Failed to fetch appointments');
      }
      const data = await res.json();
      console.log('Received appointments:', data);
      
      // Map API appointments into UI shape
      const mapped = data.map(apt => {
        const doctorName = apt.doctor?.user?.name;
        const doctorSpecialty = apt.doctor?.specialty;
        const patientName = apt.patient?.user?.name;
        // Estimate total if not stored: doctor's fee + platform 1000
        const estimatedTotal = (apt.doctor?.consultationFee || 0) + 1000;
        return {
          id: apt.id,
          doctorId: apt.doctorId,
          patientId: apt.patientId,
          doctorName,
          doctorSpecialty,
          patientName,
          date: apt.date,
          time: apt.timeLabel,
          reason: apt.reason,
          urgency: apt.urgency,
          consultationType: apt.type,
          status: apt.status,
          totalAmount: estimatedTotal
        };
      });
      console.log('Mapped appointments:', mapped);
      return mapped;
    },
    retry: 1,
    staleTime: 30_000
  });

  // Fallback to localStorage if query fails
  useEffect(() => {
    if (isError) {
      console.error('Query error, loading from localStorage:', error);
    }
  }, [isError, error]);

  // Real-time appointment updates for patients
  useEffect(() => {
    if (!on || !off || !user?.id || isDoctor) return;
    console.log('Setting up Socket.IO listeners for patient:', user.id);

    const handleStatusChanged = (data) => {
      console.log('Socket: appointment:statusChanged', data);
      if (data?.patientId === user.id) {
        // Invalidate React Query cache to refetch
        queryClient.invalidateQueries(['appointments', user.id, 'patient']);
        
        // Show toast notification
        const doctorName = data.doctor?.user?.name || 'Doctor';
        if (data.status === 'confirmed') {
          toast.success(`Appointment approved by Dr. ${doctorName}!`);
        } else if (data.status === 'cancelled') {
          toast.error(`Appointment declined by Dr. ${doctorName}`);
        } else {
          toast.info(`Appointment status updated to ${data.status}`);
        }
      }
    };

    const handleApproved = (data) => {
      console.log('Socket: appointment:approved', data);
      if (data?.patientId === user.id) {
        queryClient.invalidateQueries(['appointments', user.id, 'patient']);
        toast.success(`Appointment approved by Dr. ${data.doctorName}!`);
      }
    };

    const handleRejected = (data) => {
      console.log('Socket: appointment:rejected', data);
      if (data?.patientId === user.id) {
        queryClient.invalidateQueries(['appointments', user.id, 'patient']);
        toast.error(`Appointment declined by Dr. ${data.doctorName}`);
      }
    };

    const handleRescheduled = (data) => {
      console.log('Socket: appointment:rescheduled', data);
      if (data?.patientId === user.id) {
        // Invalidate cache to refetch all appointments
        queryClient.invalidateQueries(['appointments', user.id, 'patient']);
        toast.success(`Appointment rescheduled to ${data.newDate} at ${data.newTime}`);
      }
    };

    on('appointment:statusChanged', handleStatusChanged);
    on('appointment:approved', handleApproved);
    on('appointment:rejected', handleRejected);
    on('appointment:rescheduled', handleRescheduled);

    return () => {
      off('appointment:statusChanged', handleStatusChanged);
      off('appointment:approved', handleApproved);
      off('appointment:rejected', handleRejected);
      off('appointment:rescheduled', handleRescheduled);
    };
  }, [on, off, user?.id, isDoctor, queryClient]);

  const filteredAppointments = appointments.filter(apt => {
    if (filter === 'all') return true;
    return apt.status === filter;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'confirmed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'pending':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'cancelled':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-blue-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getConsultationIcon = (type) => {
    switch (type) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'phone':
        return <Phone className="h-4 w-4" />;
      case 'chat':
        return <MessageCircle className="h-4 w-4" />;
      default:
        return <Video className="h-4 w-4" />;
    }
  };

  const updateAppointmentStatus = async (appointmentId, newStatus) => {
    console.log('Updating appointment status:', appointmentId, 'to', newStatus);
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update status');
      
      console.log('Status updated successfully, invalidating query');
      // Invalidate query to refetch appointments
      queryClient.invalidateQueries(['appointments', user.id, isDoctor ? 'doctor' : 'patient']);
      
      // Show success message
      const appointment = appointments.find(apt => apt.id === appointmentId);
      if (newStatus === 'confirmed') {
        toast.success(`Appointment with ${appointment?.patientName || 'patient'} approved!`);
      } else if (newStatus === 'cancelled') {
        toast.error(`Appointment with ${appointment?.patientName || 'patient'} declined`);
      }
    } catch (error) {
      console.error('Failed to update status:', error);
      toast.error('Failed to update appointment status');
    }
  };

  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setShowRescheduleModal(true);
  };

  const submitReschedule = async () => {
    if (!selectedAppointment || !newDate || !newTime) {
      toast.error('Please select both date and time');
      return;
    }

    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // Reject original appointment
      await fetch(`${base}/api/appointments/${selectedAppointment.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' })
      });

      // Create new appointment
      const newAppointmentData = {
        doctorId: selectedAppointment.doctorId,
        patientId: selectedAppointment.patientId,
        date: newDate,
        timeLabel: newTime,
        reason: selectedAppointment.reason,
        urgency: selectedAppointment.urgency || 'normal',
        type: selectedAppointment.consultationType || 'video',
        status: 'confirmed'
      };

      const res = await fetch(`${base}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAppointmentData)
      });

      if (!res.ok) throw new Error('Failed to create new appointment');
      
      const newAppointment = await res.json();

      // Update local state
      setAppointments(prev => 
        prev.map(apt => apt.id === selectedAppointment.id 
          ? { ...apt, status: 'cancelled' } 
          : apt
        ).concat({
          ...selectedAppointment,
          id: newAppointment.id,
          date: newDate,
          time: newTime,
          status: 'confirmed'
        })
      );

      toast.success('Appointment rescheduled successfully!');
      setShowRescheduleModal(false);
      setSelectedAppointment(null);
      setNewDate('');
      setNewTime('');
    } catch (error) {
      toast.error('Failed to reschedule appointment');
    }
  };

  const AppointmentCard = ({ appointment }) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {isDoctor ? appointment.patientName : appointment.doctorName}
            </h3>
            {isPatient && (
              <p className="text-blue-600 font-medium">{appointment.doctorSpecialty}</p>
            )}
            <div className="flex items-center space-x-2 mt-1">
              {getStatusIcon(appointment.status)}
              <span className="text-sm font-medium capitalize text-gray-700">
                {appointment.status}
              </span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-gray-900">{formatFCFA(appointment.totalAmount || appointment.fee || 0)}</p>
          <div className="flex items-center text-gray-500 mt-1">
            {getConsultationIcon(appointment.consultationType)}
            <span className="ml-1 text-sm capitalize">{appointment.consultationType}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-600">Date & Time</p>
          <div className="flex items-center text-gray-900">
            <Calendar className="h-4 w-4 mr-1" />
            <span>{new Date(appointment.date).toLocaleDateString()}</span>
            <Clock className="h-4 w-4 ml-2 mr-1" />
            <span>{appointment.time}</span>
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-600">Urgency</p>
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            appointment.urgency === 'emergency' 
              ? 'bg-red-100 text-red-800'
              : appointment.urgency === 'urgent'
              ? 'bg-yellow-100 text-yellow-800'
              : 'bg-green-100 text-green-800'
          }`}>
            {appointment.urgency}
          </span>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-sm text-gray-600 mb-1">Reason</p>
        <p className="text-gray-900">{appointment.reason}</p>
        {appointment.symptoms && (
          <>
            <p className="text-sm text-gray-600 mb-1 mt-2">Symptoms</p>
            <p className="text-gray-900">{appointment.symptoms}</p>
          </>
        )}
      </div>

      <div className="flex items-center justify-between pt-4 border-t">
        <div className="flex space-x-2">
          {isDoctor && appointment.status === 'pending' && (
            <>
              <button
                onClick={() => updateAppointmentStatus(appointment.id, 'confirmed')}
                className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 transition-colors flex items-center"
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Approve
              </button>
              <button
                onClick={() => handleReschedule(appointment)}
                className="bg-yellow-600 text-white px-4 py-2 rounded text-sm hover:bg-yellow-700 transition-colors flex items-center"
              >
                <Calendar className="h-4 w-4 mr-1" />
                Reschedule
              </button>
              <button
                onClick={() => updateAppointmentStatus(appointment.id, 'cancelled')}
                className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700 transition-colors flex items-center"
              >
                <XCircle className="h-4 w-4 mr-1" />
                Decline
              </button>
            </>
          )}
          {appointment.status === 'confirmed' && (
            <>
              <Link
                to={`/messages`}
                state={{ appointmentId: appointment.id }}
                className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 transition-colors inline-flex items-center"
              >
                <MessageCircle className="h-4 w-4 mr-1" />
                Chat
              </Link>
              <Link
                to={`/consultation/${appointment.id}`}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 transition-colors inline-flex items-center"
              >
                <Video className="h-4 w-4 mr-1" />
                Start Video Call
              </Link>
            </>
          )}
          {isPatient && appointment.status === 'pending' && (
            <p className="text-sm text-yellow-600 flex items-center">
              <Clock className="h-4 w-4 mr-1" />
              Waiting for doctor approval...
            </p>
          )}
        </div>
        
        <div className="flex space-x-2">
          {!isDoctor && appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
            <button 
              onClick={() => updateAppointmentStatus(appointment.id, 'cancelled')}
              className="text-red-600 hover:text-red-700 text-sm font-medium"
            >
              Cancel Appointment
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading appointments...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Failed to load appointments</h2>
          <p className="text-gray-600 mb-4">{error?.message || 'Unknown error'}</p>
          <button 
            onClick={() => queryClient.invalidateQueries(['appointments', user?.id, isDoctor ? 'doctor' : 'patient'])}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {isDoctor ? 'Patient Appointments' : 'My Appointments'}
            </h1>
            <p className="text-gray-600 mt-2">
              {isDoctor 
                ? 'Manage your patient consultations and schedule'
                : 'View and manage your upcoming and past consultations'
              }
            </p>
          </div>
          {isPatient && (
            <Link 
              to="/find-doctors"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium flex items-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Book New Appointment
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-8">
          <div className="flex items-center space-x-4">
            <Filter className="h-5 w-5 text-gray-400" />
            <div className="flex space-x-2">
              {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    filter === status
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Appointments List */}
        <div className="space-y-6">
          {filteredAppointments.length > 0 ? (
            filteredAppointments.map((appointment) => (
              <AppointmentCard key={appointment.id} appointment={appointment} />
            ))
          ) : (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {filter === 'all' ? 'No appointments found' : `No ${filter} appointments`}
              </h3>
              <p className="text-gray-600 mb-4">
                {isPatient 
                  ? "You haven't booked any appointments yet."
                  : "No patient appointments to show."
                }
              </p>
              {isPatient && (
                <Link 
                  to="/find-doctors"
                  className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors font-medium inline-flex items-center"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Book Your First Appointment
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Reschedule Modal */}
        {showRescheduleModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Reschedule Appointment</h3>
              <p className="text-sm text-gray-600 mb-4">
                Rescheduling appointment with {selectedAppointment?.patientName}
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    New Date
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    New Time
                  </label>
                  <select
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select time...</option>
                    <option value="08:00">08:00 AM</option>
                    <option value="09:00">09:00 AM</option>
                    <option value="10:00">10:00 AM</option>
                    <option value="11:00">11:00 AM</option>
                    <option value="14:00">02:00 PM</option>
                    <option value="15:00">03:00 PM</option>
                    <option value="16:00">04:00 PM</option>
                    <option value="17:00">05:00 PM</option>
                  </select>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setSelectedAppointment(null);
                    setNewDate('');
                    setNewTime('');
                  }}
                  className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={submitReschedule}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-medium"
                >
                  Confirm Reschedule
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Appointments;
