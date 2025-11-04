import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  MessageCircle, 
  Users, 
  Clock, 
  FileText,
  Activity,
  CheckCircle,
  AlertCircle,
  Video,
  X,
  Check
} from 'lucide-react';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const { on, off } = useSocket();
  const [latestBooking, setLatestBooking] = useState(null); // { patientName, appointmentId }
  const [doctorMessages, setDoctorMessages] = useState([]);
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [newAppointmentDate, setNewAppointmentDate] = useState('');
  const [newAppointmentTime, setNewAppointmentTime] = useState('');

  const todayAppointments = [
    {
      id: 1,
      patient: 'Jane Tabi',
      time: '10:00 AM',
      type: 'Video Consultation',
      status: 'upcoming',
      reason: 'Follow-up checkup'
    },
    {
      id: 2,
      patient: 'Etta Mary',
      time: '2:30 PM',
      type: 'Initial Consultation',
      status: 'upcoming',
      reason: 'Chest pain'
    },
    {
      id: 3,
      patient: 'Messio Ulrich',
      time: '4:00 PM',
      type: 'Video Consultation',
      status: 'completed',
      reason: 'Prescription renewal'
    }
  ];

  // Real-time booking alerts
  useEffect(() => {
    const handler = (payload) => {
      // If payload includes doctorId, ensure it matches this doctor (when available)
      if (payload?.data?.doctorId && user?.id && payload.data.doctorId !== user.id) return;
      const msg = payload?.message || 'A new appointment has been booked.';
      toast.success(msg);
      if (payload?.data?.patientName) {
        setLatestBooking({
          patientName: payload.data.patientName,
          appointmentId: payload.data.appointmentId,
        });
      }
    };
    on && on('appointment:booked', handler);
    return () => {
      off && off('appointment:booked', handler);
    };
  }, [on, off, user?.id]);

  // Load recent patient messages for quick access
  useEffect(() => {
    const loadMessages = async () => {
      try {
        if (!user?.id) return;
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const url = `${base}/api/messages?for=doctor&limit=5`;
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.json();
        setDoctorMessages(Array.isArray(data) ? data : []);
      } catch {}
    };
    loadMessages();
  }, [user?.id]);

  // Live updates for messages
  useEffect(() => {
    const handler = (msg) => {
      setDoctorMessages(prev => [{ ...msg }, ...prev].slice(0, 5));
    };
    on && on('message:new', handler);
    return () => { off && off('message:new', handler); };
  }, [on, off]);

  // Handle appointment approval/rejection
  const handleAppointmentAction = async (appointmentId, action) => {
    if (action === 'reject') {
      // For rejection, show reschedule modal
      const appointment = pendingAppointments.find(apt => apt.id === appointmentId);
      setSelectedAppointment(appointment);
      setShowRescheduleModal(true);
      return;
    }

    // For approval, proceed normally
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const url = `${base}/api/appointments/${appointmentId}/status`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          status: action === 'approve' ? 'confirmed' : 'rejected',
          doctorId: user?.id 
        })
      });
      
      if (res.ok) {
        // Remove from pending list
        setPendingAppointments(prev => prev.filter(apt => apt.id !== appointmentId));
        
        // Show success message
        const actionText = action === 'approve' ? 'approved' : 'rejected';
        toast.success(`Appointment ${actionText} successfully`);
        
        // Emit socket event for real-time notification to patient
        if (on && off) {
          const socket = on._socket || on; // Try to get socket instance
          if (socket && socket.emit) {
            socket.emit('appointment:' + action, {
              appointmentId,
              doctorName: user?.name || 'Doctor',
              patientId: pendingAppointments.find(apt => apt.id === appointmentId)?.patientId,
              date: pendingAppointments.find(apt => apt.id === appointmentId)?.date,
              time: pendingAppointments.find(apt => apt.id === appointmentId)?.time,
            });
          }
        }
      } else {
        const errorData = await res.json().catch(() => ({}));
        const errorMessage = errorData.message || `Failed to update appointment (${res.status})`;
        toast.error(errorMessage);
        console.error('Appointment update failed:', res.status, errorData);
      }
    } catch (error) {
      console.error('Error updating appointment:', error);
      toast.error(`Network error: ${error.message || 'Failed to update appointment'}`);
    }
  };

  // Handle reschedule appointment
  const handleRescheduleAppointment = async () => {
    if (!selectedAppointment || !newAppointmentDate || !newAppointmentTime) {
      toast.error('Please select both date and time for the new appointment');
      return;
    }

    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // First, reject the original appointment
      const rejectUrl = `${base}/api/appointments/${selectedAppointment.id}/status`;
      const rejectRes = await fetch(rejectUrl, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          status: 'rejected',
          doctorId: user?.id 
        })
      });

      if (rejectRes.ok) {
        // Create new appointment with rescheduled details
        const newAppointmentUrl = `${base}/api/appointments`;
        const newAppointmentPayload = {
          doctorId: user?.id,
          patientId: selectedAppointment.patientId,
          date: newAppointmentDate,
          timeLabel: newAppointmentTime,
          reason: selectedAppointment.reason,
          urgency: selectedAppointment.urgency || 'medium',
          type: selectedAppointment.consultationType,
          status: 'confirmed',
          isRescheduled: true,
          originalAppointmentId: selectedAppointment.id
        };

        const newAppointmentRes = await fetch(newAppointmentUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(newAppointmentPayload)
        });

        if (newAppointmentRes.ok) {
          const newAppointment = await newAppointmentRes.json();
          
          // Remove from pending list
          setPendingAppointments(prev => prev.filter(apt => apt.id !== selectedAppointment.id));
          
          // Show success message
          toast.success('Appointment rejected and new appointment scheduled successfully');
          
          // Emit socket event for real-time notification to patient
          if (on && off) {
            const socket = on._socket || on; // Try to get socket instance
            if (socket && socket.emit) {
              socket.emit('appointment:rescheduled', {
                originalAppointmentId: selectedAppointment.id,
                newAppointmentId: newAppointment.id,
                doctorName: user?.name || 'Doctor',
                patientId: selectedAppointment.patientId,
                originalDate: selectedAppointment.date,
                originalTime: selectedAppointment.time,
                newDate: newAppointmentDate,
                newTime: newAppointmentTime,
                reason: selectedAppointment.reason
              });
            }
          }
          
          // Close modal and reset form
          setShowRescheduleModal(false);
          setSelectedAppointment(null);
          setNewAppointmentDate('');
          setNewAppointmentTime('');
        } else {
          toast.error('Failed to create new appointment');
        }
      } else {
        toast.error('Failed to reject original appointment');
      }
    } catch (error) {
      console.error('Error rescheduling appointment:', error);
      toast.error('Failed to reschedule appointment');
    }
  };

  // Close reschedule modal
  const closeRescheduleModal = () => {
    setShowRescheduleModal(false);
    setSelectedAppointment(null);
    setNewAppointmentDate('');
    setNewAppointmentTime('');
  };

  // Listen for new pending appointments and real-time updates
  useEffect(() => {
    const handleAppointmentCreated = (apt) => {
      if (apt?.doctorId === user?.id && apt?.status === 'pending') {
        setPendingAppointments(prev => [apt, ...prev]);
        toast.success('New appointment request received');
      }
    };

    const handleAppointmentUpdated = (apt) => {
      if (apt?.doctorId === user?.id) {
        toast.info('An appointment has been updated');
      }
    };

    const handleAppointmentStatusChanged = (apt) => {
      if (apt?.doctorId === user?.id) {
        // Remove from pending if status changed
        setPendingAppointments(prev => prev.filter(p => p.id !== apt.id));
        toast.info(`Appointment status changed to ${apt.status}`);
      }
    };

    const handleAppointmentPending = (appointmentData) => {
      if (appointmentData?.doctorId === user?.id) {
        setPendingAppointments(prev => [appointmentData, ...prev]);
        toast.success('New appointment request received');
      }
    };
    
    on && on('appointment:created', handleAppointmentCreated);
    on && on('appointment:updated', handleAppointmentUpdated);
    on && on('appointment:statusChanged', handleAppointmentStatusChanged);
    on && on('appointment:pending', handleAppointmentPending);
    
    return () => {
      off && off('appointment:created', handleAppointmentCreated);
      off && off('appointment:updated', handleAppointmentUpdated);
      off && off('appointment:statusChanged', handleAppointmentStatusChanged);
      off && off('appointment:pending', handleAppointmentPending);
    };
  }, [on, off, user?.id]);

  // Load persisted latest booking from API on mount
  useEffect(() => {
    const loadLatest = async () => {
      try {
        if (!user?.id) return;
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const url = `${base}/api/appointments?userId=${user.id}&role=doctor&limit=1`;
        const res = await fetch(url);
        if (!res.ok) return; // silently ignore
        const list = await res.json();
        const first = Array.isArray(list) ? list[0] : null;
        if (first) {
          setLatestBooking({
            patientName: first.patient?.user?.name || first.patientName || 'Patient',
            appointmentId: first.id,
          });
        }
      } catch {
        // ignore API errors
      }
    };
    loadLatest();
  }, [user?.id]);

  // Load pending appointments
  useEffect(() => {
    const loadPendingAppointments = async () => {
      try {
        if (!user?.id) return;
        console.log('Loading pending appointments for doctor userId:', user.id);
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const url = `${base}/api/appointments?userId=${user.id}&role=doctor&status=pending`;
        console.log('Fetching from:', url);
        const res = await fetch(url);
        if (!res.ok) {
          console.error('Failed to load appointments:', res.status, res.statusText);
          return;
        }
        const data = await res.json();
        console.log('Received pending appointments:', data);
        
        // Map to include patient name from nested structure
        const mapped = data.map(apt => ({
          id: apt.id,
          patientId: apt.patientId,
          patientName: apt.patient?.user?.name || 'Patient',
          date: new Date(apt.date).toLocaleDateString(),
          time: apt.timeLabel,
          reason: apt.reason,
          urgency: apt.urgency,
          consultationType: apt.type,
          consultationFee: apt.doctor?.consultationFee || 0
        }));
        
        setPendingAppointments(mapped);
      } catch (error) {
        console.error('Error loading pending appointments:', error);
      }
    };
    loadPendingAppointments();
  }, [user?.id]);

  // Temporary mock for recent messages to avoid undefined reference
  const recentMessages = [
    {
      id: 'm1',
      patient: 'Jane Tabi',
      message: 'Thank you for the last consultation. I have a quick question about the dosage.',
      time: '09:15 AM',
      unread: true,
    },
    {
      id: 'm2',
      patient: 'Etta Mary',
      message: 'Uploaded the lab results. Please advise next steps.',
      time: 'Yesterday',
      unread: false,
    }
  ];


  const stats = [
    { label: 'Today\'s Appointments', value: '8', icon: Calendar, color: 'blue' },
    { label: 'Total Patients', value: '247', icon: Users, color: 'green' }
  ];

  return (
    <>
      <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Good morning
          </h1>
          <p className="text-gray-600 mt-2">
            You have {todayAppointments.filter(apt => apt.status === 'upcoming').length} appointments scheduled for today
          </p>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-lg shadow mb-4">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Actions</h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link 
                to="/consultation/1" 
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Video className="h-8 w-8 text-red-600 mb-2" />
                <span className="text-sm font-medium text-gray-900">Start Video Call</span>
              </Link>
              <Link 
                to="/doctor/availability" 
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Calendar className="h-8 w-8 text-blue-600 mb-2" />
                <span className="text-sm font-medium text-gray-900">Set Availability</span>
              </Link>
              
              <Link 
                to="/doctor/patients" 
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Users className="h-8 w-8 text-green-600 mb-2" />
                <span className="text-sm font-medium text-gray-900">Patient List</span>
              </Link>

              <Link 
                to="/doctor/prescriptions" 
                className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <FileText className="h-8 w-8 text-purple-600 mb-2" />
                <span className="text-sm font-medium text-gray-900">Prescriptions</span>
              </Link>
            </div>
          </div>
        </div>
        {latestBooking && (
          <div className="mb-8">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-900 text-sm">
                <span className="font-semibold">Latest booking:</span> {latestBooking.patientName}
              </p>
              {latestBooking.appointmentId && (
                <p className="mt-2">
                  <Link
                    to={`/doctor/schedule?appointmentId=${latestBooking.appointmentId}`}
                    className="text-blue-700 hover:text-blue-800 text-sm font-medium"
                  >
                    View appointment details
                  </Link>
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left column */}
          <div className="lg:col-span-2">
            {/* Pending Appointments */}
            {pendingAppointments.length > 0 && (
              <div className="bg-white rounded-lg shadow mb-8">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-semibold text-gray-900">Pending Appointments</h2>
                    <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                      {pendingAppointments.length} pending
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    {pendingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <h3 className="font-semibold text-gray-900">{appointment.patientName}</h3>
                              <span className="ml-2 inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Pending
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{appointment.reason}</p>
                            <div className="flex items-center text-sm text-gray-500 space-x-4">
                              <div className="flex items-center">
                                <Calendar className="h-4 w-4 mr-1" />
                                <span>{appointment.date}</span>
                              </div>
                              <div className="flex items-center">
                                <Clock className="h-4 w-4 mr-1" />
                                <span>{appointment.time}</span>
                              </div>
                              <div className="flex items-center">
                                <Video className="h-4 w-4 mr-1" />
                                <span className="capitalize">{appointment.consultationType}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() => handleAppointmentAction(appointment.id, 'approve')}
                              className="flex items-center px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 transition-colors"
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleAppointmentAction(appointment.id, 'reject')}
                              className="flex items-center px-3 py-2 bg-yellow-600 text-white text-sm font-medium rounded-md hover:bg-yellow-700 transition-colors"
                            >
                              <Calendar className="h-4 w-4 mr-1" />
                              Reschedule
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Today's Schedule */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Today's Schedule</h2>
                  <Link to="/doctor/schedule" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    View full schedule
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {todayAppointments.map((appointment) => (
                    <div key={appointment.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900">{appointment.patient}</h3>
                          <p className="text-sm text-gray-600">{appointment.reason}</p>
                          <div className="flex items-center mt-2 text-sm text-gray-500">
                            <Clock className="h-4 w-4 mr-1" />
                            <span>{appointment.time}</span>
                            <span className="mx-2">•</span>
                            <span>{appointment.type}</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {appointment.status === 'completed' ? (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Completed
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                              <Clock className="h-3 w-3 mr-1" />
                              Upcoming
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-1">
            {/* Patient Messages Quick Access */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Patient Messages</h2>
                  <Link to="/messages" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    View all
                  </Link>
                </div>
              </div>
              <div className="p-6">
                {doctorMessages && doctorMessages.length > 0 ? (
                  <div className="space-y-4">
                    {doctorMessages.map((m) => (
                      <Link
                        key={m.id || `${m.threadId || m.senderId}-${m.createdAt || ''}`}
                        to={`/messages?thread=${encodeURIComponent(m.threadId || m.senderId || '')}`}
                        className="block border-l-4 border-blue-500 pl-4 hover:bg-gray-50 rounded"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-gray-900">{m.patientName || m.senderName || 'Patient'}</h4>
                          {m.unread && (
                            <span className="w-2 h-2 bg-red-600 rounded-full"></span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mb-2 truncate">{m.text || m.message || ''}</p>
                        <p className="text-xs text-gray-500">{m.time || (m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : '')}</p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-sm text-gray-500">
                    No messages
                  </div>
                )}
              </div>
            </div>

            {/* Verification Status */}
            {!user?.verified && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mt-6">
                <div className="flex items-center mb-4">
                  <AlertCircle className="h-6 w-6 text-yellow-600 mr-2" />
                  <h3 className="font-semibold text-yellow-800">Account Verification</h3>
                </div>
                <p className="text-yellow-700 text-sm mb-4">
                  Your account is pending verification. Please upload your medical license and credentials.
                </p>
                <Link 
                  to="/doctor/verification" 
                  className="bg-yellow-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-yellow-700 transition-colors"
                >
                  Complete Verification
                </Link>
              </div>
            )}

            {/* Reschedule Modal */}
            {showRescheduleModal && selectedAppointment && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Reschedule Appointment</h3>
                    <button
                      onClick={closeRescheduleModal}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">
                      <span className="font-medium">Patient:</span> {selectedAppointment.patientName}
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      <span className="font-medium">Original Date:</span> {selectedAppointment.date} at {selectedAppointment.time}
                    </p>
                    <p className="text-sm text-gray-600 mb-4">
                      <span className="font-medium">Reason:</span> {selectedAppointment.reason}
                    </p>
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Date
                      </label>
                      <input
                        type="date"
                        value={newAppointmentDate}
                        onChange={(e) => setNewAppointmentDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Time
                      </label>
                      <select
                        value={newAppointmentTime}
                        onChange={(e) => setNewAppointmentTime(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select a time</option>
                        <option value="09:00">9:00 AM</option>
                        <option value="09:30">9:30 AM</option>
                        <option value="10:00">10:00 AM</option>
                        <option value="10:30">10:30 AM</option>
                        <option value="11:00">11:00 AM</option>
                        <option value="11:30">11:30 AM</option>
                        <option value="14:00">2:00 PM</option>
                        <option value="14:30">2:30 PM</option>
                        <option value="15:00">3:00 PM</option>
                        <option value="15:30">3:30 PM</option>
                        <option value="16:00">4:00 PM</option>
                        <option value="16:30">4:30 PM</option>
                        <option value="17:00">5:00 PM</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      onClick={closeRescheduleModal}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleRescheduleAppointment}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                    >
                      Schedule New Appointment
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </>
  );
};

export default DoctorDashboard;


