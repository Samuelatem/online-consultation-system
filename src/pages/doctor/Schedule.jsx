import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Plus, Clock, Edit2, X, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import toast from 'react-hot-toast';

const Schedule = () => {
  const { user } = useAuth();
  const { on, off } = useSocket();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(null);
  const itemRefs = useRef({});
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  // Load all appointments for this doctor
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['doctor-schedule', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      console.log('Loading schedule for doctor userId:', user.id);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const url = `${base}/api/appointments?userId=${user.id}&role=doctor`;
      console.log('Fetching from:', url);
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load appointments');
      const data = await res.json();
      console.log('Received appointments:', data);
      
      // Map to schedule format
      return data.map(apt => ({
        id: apt.id,
        date: new Date(apt.date).toISOString().split('T')[0],
        dateObj: new Date(apt.date),
        time: apt.timeLabel,
        patient: apt.patient?.user?.name || 'Patient',
        patientId: apt.patientId,
        type: apt.type === 'video' ? 'Video' : apt.type === 'phone' ? 'Phone' : 'Chat',
        notes: apt.reason,
        status: apt.status,
        urgency: apt.urgency
      })).sort((a, b) => a.dateObj - b.dateObj);
    },
    staleTime: 30_000
  });

  // Real-time updates for appointments
  useEffect(() => {
    if (!on || !off || !user?.id) return;
    console.log('Setting up Socket.IO listeners for doctor schedule');

    const handleAppointmentCreated = (apt) => {
      console.log('Socket: appointment:created', apt);
      if (apt?.doctorId === user?.id) {
        queryClient.invalidateQueries(['doctor-schedule', user.id]);
        toast.success(`New appointment request from ${apt.patient?.user?.name || 'patient'}`);
      }
    };

    const handleAppointmentUpdated = (apt) => {
      console.log('Socket: appointment:updated', apt);
      if (apt?.doctorId === user?.id) {
        queryClient.invalidateQueries(['doctor-schedule', user.id]);
        toast.info('An appointment has been updated');
      }
    };

    const handleAppointmentStatusChanged = (apt) => {
      console.log('Socket: appointment:statusChanged', apt);
      if (apt?.doctorId === user?.id) {
        queryClient.invalidateQueries(['doctor-schedule', user.id]);
        toast.info(`Appointment status changed to ${apt.status}`);
      }
    };

    const handleAppointmentPending = (apt) => {
      console.log('Socket: appointment:pending', apt);
      if (apt?.doctorId === user?.id) {
        queryClient.invalidateQueries(['doctor-schedule', user.id]);
        toast.success(`New appointment request from ${apt.patient?.user?.name || 'patient'}`);
      }
    };

    on('appointment:created', handleAppointmentCreated);
    on('appointment:updated', handleAppointmentUpdated);
    on('appointment:statusChanged', handleAppointmentStatusChanged);
    on('appointment:pending', handleAppointmentPending);

    return () => {
      off('appointment:created', handleAppointmentCreated);
      off('appointment:updated', handleAppointmentUpdated);
      off('appointment:statusChanged', handleAppointmentStatusChanged);
      off('appointment:pending', handleAppointmentPending);
    };
  }, [on, off, user?.id, queryClient]);

  const grouped = useMemo(() => {
    return appointments.reduce((acc, it) => {
      (acc[it.date] ||= []).push(it);
      return acc;
    }, {});
  }, [appointments]);

  // Focus and highlight appointment by query param
  useEffect(() => {
    const idParam = searchParams.get('appointmentId');
    if (!idParam) return;
    const idNum = Number(idParam);
    if (!Number.isFinite(idNum)) return;
    setSelectedId(idNum);
    // scroll after paint
    setTimeout(() => {
      const el = itemRefs.current[idNum];
      if (el?.scrollIntoView) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }, [searchParams, appointments]);

  // Update appointment status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ appointmentId, status }) => {
      console.log('Updating appointment status:', appointmentId, 'to', status);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Failed to update status');
      return res.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(['doctor-schedule', user?.id]);
      const statusText = variables.status === 'confirmed' ? 'approved' : variables.status === 'cancelled' ? 'declined' : 'updated';
      toast.success(`Appointment ${statusText}`);
    },
    onError: (error) => {
      console.error('Failed to update status:', error);
      toast.error('Failed to update appointment status');
    }
  });

  // Reschedule mutation
  const rescheduleMutation = useMutation({
    mutationFn: async ({ oldAppointmentId, appointmentData }) => {
      console.log('Rescheduling appointment:', oldAppointmentId, appointmentData);
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // First, get the doctor profile ID from user ID
      const doctorsRes = await fetch(`${base}/api/doctors`);
      if (!doctorsRes.ok) throw new Error('Failed to load doctors');
      const doctors = await doctorsRes.json();
      const myDoctor = doctors.find(d => d.user?.id === user.id);
      if (!myDoctor) throw new Error('Doctor profile not found');
      
      console.log('Found doctor profile ID:', myDoctor.id);
      
      // Cancel old appointment
      console.log('Cancelling old appointment:', oldAppointmentId);
      const cancelRes = await fetch(`${base}/api/appointments/${oldAppointmentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' })
      });
      
      if (!cancelRes.ok) {
        const errorData = await cancelRes.json().catch(() => ({}));
        console.error('Failed to cancel old appointment:', errorData);
        throw new Error('Failed to cancel old appointment');
      }

      // Create new appointment with doctor profile ID
      const newAppointmentData = {
        ...appointmentData,
        doctorId: myDoctor.id // Use doctor profile ID, not user ID
      };
      
      console.log('Creating new appointment:', newAppointmentData);
      const res = await fetch(`${base}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAppointmentData)
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('Failed to create new appointment:', res.status, errorData);
        throw new Error(`Failed to create new appointment: ${errorData.error || res.statusText}`);
      }
      
      const newAppointment = await res.json();
      console.log('New appointment created:', newAppointment);
      return newAppointment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['doctor-schedule', user?.id]);
      toast.success('Appointment rescheduled successfully!');
      setShowRescheduleModal(false);
      setAppointmentToReschedule(null);
      setNewDate('');
      setNewTime('');
    },
    onError: (error) => {
      console.error('Failed to reschedule:', error);
      toast.error('Failed to reschedule appointment');
    }
  });

  const handleReschedule = (appointment) => {
    setAppointmentToReschedule(appointment);
    setNewDate('');
    setNewTime('');
    setShowRescheduleModal(true);
  };

  const submitReschedule = () => {
    if (!newDate || !newTime || !appointmentToReschedule) {
      toast.error('Please select both date and time');
      return;
    }

    rescheduleMutation.mutate({
      oldAppointmentId: appointmentToReschedule.id,
      appointmentData: {
        // doctorId will be filled in by the mutation after fetching profile
        patientId: appointmentToReschedule.patientId,
        date: newDate,
        timeLabel: newTime,
        reason: appointmentToReschedule.notes,
        urgency: appointmentToReschedule.urgency || 'normal',
        type: appointmentToReschedule.type.toLowerCase(),
        status: 'confirmed'
      }
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Confirmed</span>;
      case 'pending':
        return <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800"><AlertCircle className="h-3 w-3 mr-1" />Pending</span>;
      case 'cancelled':
        return <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Cancelled</span>;
      case 'completed':
        return <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800"><CheckCircle className="h-3 w-3 mr-1" />Completed</span>;
      default:
        return <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Calendar className="h-6 w-6 text-blue-600 mr-2" /> Schedule
          </h1>
          <p className="text-gray-600 mt-1">
            {appointments.length} total appointments • Real-time updates enabled
          </p>
        </div>
      </div>

      {/* List */}
      {Object.keys(grouped).length > 0 ? (
        <div className="space-y-6">
          {Object.keys(grouped).sort().map(date => (
            <div key={date} className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-lg text-gray-900">
                    {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </h2>
                  <span className="text-sm text-gray-500">{grouped[date].length} appointments</span>
                </div>
              </div>
              <div className="divide-y">
                {grouped[date].map(item => (
                  <div
                    key={item.id}
                    ref={el => { itemRefs.current[item.id] = el; }}
                    className={`p-4 hover:bg-gray-50 transition-colors ${item.id === selectedId ? 'ring-2 ring-blue-500 bg-blue-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-gray-900 font-semibold">{item.patient}</h3>
                          {getStatusBadge(item.status)}
                          {item.urgency === 'urgent' && (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                              Urgent
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            <span>{item.time}</span>
                          </div>
                          <span>•</span>
                          <span>{item.type}</span>
                          <span>•</span>
                          <span>{item.notes}</span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        {item.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateStatusMutation.mutate({ appointmentId: item.id, status: 'confirmed' })}
                              className="px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700 transition-colors"
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleReschedule(item)}
                              className="px-3 py-1.5 bg-yellow-600 text-white text-sm font-medium rounded hover:bg-yellow-700 transition-colors"
                              title="Reschedule"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => updateStatusMutation.mutate({ appointmentId: item.id, status: 'cancelled' })}
                              className="px-3 py-1.5 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700 transition-colors"
                              title="Decline"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {item.status === 'confirmed' && (
                          <button
                            onClick={() => handleReschedule(item)}
                            className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 transition-colors inline-flex items-center"
                          >
                            <Edit2 className="h-4 w-4 mr-1" />
                            Reschedule
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments scheduled</h3>
          <p className="text-gray-600">Your schedule is empty. Appointments will appear here when patients book with you.</p>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && appointmentToReschedule && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Reschedule Appointment</h3>
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setAppointmentToReschedule(null);
                  setNewDate('');
                  setNewTime('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="mb-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">Patient:</span> {appointmentToReschedule.patient}
              </p>
              <p className="text-sm text-gray-600 mb-1">
                <span className="font-medium">Current:</span> {appointmentToReschedule.date} at {appointmentToReschedule.time}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Reason:</span> {appointmentToReschedule.notes}
              </p>
            </div>
            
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
                  <option value="08:30">08:30 AM</option>
                  <option value="09:00">09:00 AM</option>
                  <option value="09:30">09:30 AM</option>
                  <option value="10:00">10:00 AM</option>
                  <option value="10:30">10:30 AM</option>
                  <option value="11:00">11:00 AM</option>
                  <option value="11:30">11:30 AM</option>
                  <option value="14:00">02:00 PM</option>
                  <option value="14:30">02:30 PM</option>
                  <option value="15:00">03:00 PM</option>
                  <option value="15:30">03:30 PM</option>
                  <option value="16:00">04:00 PM</option>
                  <option value="16:30">04:30 PM</option>
                  <option value="17:00">05:00 PM</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setAppointmentToReschedule(null);
                  setNewDate('');
                  setNewTime('');
                }}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={submitReschedule}
                disabled={rescheduleMutation.isLoading}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {rescheduleMutation.isLoading ? 'Rescheduling...' : 'Confirm Reschedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Schedule;
