import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import toast from 'react-hot-toast';
import { 
  Calendar, 
  MessageCircle, 
  FileText, 
  Clock, 
  User, 
  Heart,
  Activity,
  Plus,
  Bell,
  Video,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';

const PatientDashboard = () => {
  const { user } = useAuth();
  const { on, off } = useSocket();
  const queryClient = useQueryClient();
  const [notifications, setNotifications] = useState([]);

  // Load upcoming appointments for this patient
  const { data: upcomingAppointments = [] } = useQuery({
    queryKey: ['patient-upcoming', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/appointments?patientId=${user.id}`);
      if (!res.ok) throw new Error('Failed to load appointments');
      const data = await res.json();
      // Map and filter upcoming (today or future, not cancelled)
      const now = new Date();
      return data
        .filter(a => a.status !== 'cancelled')
        .filter(a => (new Date(a.date)) >= new Date(now.toDateString()))
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 5)
        .map(a => ({
          id: a.id,
          doctor: a.doctor?.user?.name || 'Doctor',
          specialty: a.doctor?.specialty || '',
          date: new Date(a.date).toLocaleDateString(),
          time: a.timeLabel,
          type: a.type === 'video' ? 'Video Consultation' : a.type,
          status: a.status
        }));
    },
    staleTime: 60_000
  });

  // Recent messages: direct access only (no static list)

  // Listen for appointment status updates
  useEffect(() => {
    const handleAppointmentCreated = (apt) => {
      if (apt?.patientId === user?.id) {
        const doctorName = apt.doctor?.user?.name || 'Doctor';
        const message = `New appointment created with Dr. ${doctorName}`;
        toast.success(message);
        
        setNotifications(prev => [{
          id: `created-${apt.id}-${Date.now()}`,
          type: 'created',
          title: 'Appointment Created',
          message,
          timestamp: new Date(),
          appointmentId: apt.id,
          read: false
        }, ...prev]);
      }
    };

    const handleAppointmentUpdated = (apt) => {
      if (apt?.patientId === user?.id) {
        const doctorName = apt.doctor?.user?.name || 'Doctor';
        const message = `Your appointment with Dr. ${doctorName} has been updated`;
        toast.info(message);
        
        setNotifications(prev => [{
          id: `updated-${apt.id}-${Date.now()}`,
          type: 'updated',
          title: 'Appointment Updated',
          message,
          timestamp: new Date(),
          appointmentId: apt.id,
          read: false
        }, ...prev]);
      }
    };

    const handleAppointmentStatusChanged = (apt) => {
      if (apt?.patientId === user?.id) {
        const doctorName = apt.doctor?.user?.name || 'Doctor';
        const status = apt.status;
        let message = `Your appointment with Dr. ${doctorName} is now ${status}`;
        
        if (status === 'confirmed') {
          toast.success(message);
        } else if (status === 'cancelled' || status === 'rejected') {
          toast.error(message);
        } else {
          toast.info(message);
        }
        
        // Invalidate appointments cache to refresh UI
        queryClient.invalidateQueries(['patient-upcoming', user.id]);
        
        setNotifications(prev => [{
          id: `status-${apt.id}-${Date.now()}`,
          type: status,
          title: `Appointment ${status}`,
          message,
          timestamp: new Date(),
          appointmentId: apt.id,
          read: false
        }, ...prev]);
      }
    };

    const handleAppointmentApproved = (data) => {
      if (data?.patientId === user?.id) {
        const message = `Your appointment with Dr. ${data.doctorName} on ${data.date} at ${data.time} has been approved!`;
        toast.success(message);
        
        // Invalidate appointments cache to refresh UI
        queryClient.invalidateQueries(['patient-upcoming', user.id]);
        
        setNotifications(prev => [{
          id: `approved-${data.appointmentId}-${Date.now()}`,
          type: 'approved',
          title: 'Appointment Approved',
          message,
          timestamp: new Date(),
          appointmentId: data.appointmentId,
          read: false
        }, ...prev]);
      }
    };

    const handleAppointmentRejected = (data) => {
      if (data?.patientId === user?.id) {
        const message = `Your appointment with Dr. ${data.doctorName} on ${data.date} at ${data.time} has been rejected.`;
        toast.error(message);
        
        // Invalidate appointments cache to refresh UI
        queryClient.invalidateQueries(['patient-upcoming', user.id]);
        
        setNotifications(prev => [{
          id: `rejected-${data.appointmentId}-${Date.now()}`,
          type: 'rejected',
          title: 'Appointment Rejected',
          message,
          timestamp: new Date(),
          appointmentId: data.appointmentId,
          read: false
        }, ...prev]);
      }
    };

    const handleAppointmentRescheduled = (data) => {
      if (data?.patientId === user?.id) {
        const message = `Your appointment with Dr. ${data.doctorName} has been rescheduled from ${data.originalDate} at ${data.originalTime} to ${data.newDate} at ${data.newTime}.`;
        toast.success(message);
        
        setNotifications(prev => [{
          id: `rescheduled-${data.newAppointmentId}-${Date.now()}`,
          type: 'rescheduled',
          title: 'Appointment Rescheduled',
          message,
          timestamp: new Date(),
          appointmentId: data.newAppointmentId,
          read: false
        }, ...prev]);
      }
    };

    on && on('appointment:created', handleAppointmentCreated);
    on && on('appointment:updated', handleAppointmentUpdated);
    on && on('appointment:statusChanged', handleAppointmentStatusChanged);
    on && on('appointment:approve', handleAppointmentApproved);
    on && on('appointment:reject', handleAppointmentRejected);
    on && on('appointment:rescheduled', handleAppointmentRescheduled);

    return () => {
      off && off('appointment:created', handleAppointmentCreated);
      off && off('appointment:updated', handleAppointmentUpdated);
      off && off('appointment:statusChanged', handleAppointmentStatusChanged);
      off && off('appointment:approve', handleAppointmentApproved);
      off && off('appointment:reject', handleAppointmentRejected);
      off && off('appointment:rescheduled', handleAppointmentRescheduled);
    };
  }, [on, off, user?.id, queryClient]);

  // Load notifications - need to get patient profile ID first
  useEffect(() => {
    const loadNotifications = async () => {
      try {
        if (!user?.id) return;
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        
        // First, get patient profile to find patientId
        const patientsRes = await fetch(`${base}/api/patients`);
        if (!patientsRes.ok) {
          setNotifications([]);
          return;
        }
        const patients = await patientsRes.json();
        const myPatient = patients.find(p => p.user?.id === user.id);
        
        if (!myPatient) {
          setNotifications([]);
          return;
        }
        
        // Now get notifications using patientId
        const url = `${base}/api/notifications/patient/${myPatient.id}`;
        const res = await fetch(url);
        if (!res.ok) {
          setNotifications([]);
          return;
        }
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error loading notifications:', error);
        setNotifications([]);
      }
    };
    loadNotifications();
  }, [user?.id]);

  const healthMetrics = [
    { label: 'Blood Pressure', value: '120/80', status: 'normal', icon: Heart },
    { label: 'Heart Rate', value: '72 bpm', status: 'normal', icon: Activity },
    { label: 'Weight', value: '70 kg', status: 'stable', icon: User },
    { label: 'Last Checkup', value: '2 weeks ago', status: 'recent', icon: Clock }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome
          </h1>
          <p className="text-gray-600 mt-2">
            Here's an overview of your health and upcoming appointments
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Link 
            to="/symptom-checker" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <Activity className="h-8 w-8 text-indigo-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Symptom Checker</h3>
                <p className="text-sm text-gray-600">Get suggestions</p>
              </div>
            </div>
          </Link>
          <Link 
            to="/find-doctors" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Find Doctors</h3>
                <p className="text-sm text-gray-600">Search specialists</p>
              </div>
            </div>
          </Link>
          
          <Link 
            to="/consultation/1" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <Video className="h-8 w-8 text-red-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Video Call</h3>
                <p className="text-sm text-gray-600">Start a consultation</p>
              </div>
            </div>
          </Link>
          
          <Link 
            to="/appointments" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Appointments</h3>
                <p className="text-sm text-gray-600">View schedule</p>
              </div>
            </div>
          </Link>

          <Link 
            to="/messages" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <MessageCircle className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Messages</h3>
                <p className="text-sm text-gray-600">Chat with doctors</p>
              </div>
            </div>
          </Link>

          <Link 
            to="/medical-records" 
            className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow"
          >
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <h3 className="font-semibold text-gray-900">Records</h3>
                <p className="text-sm text-gray-600">Medical history</p>
              </div>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upcoming Appointments */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Upcoming Appointments</h2>
                  <Link to="/appointments" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    View all
                  </Link>
                </div>
              </div>
              <div className="p-6">
                {upcomingAppointments.length > 0 ? (
                  <div className="space-y-4">
                    {upcomingAppointments.map((appointment) => (
                      <div key={appointment.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-gray-900">{appointment.doctor}</h3>
                            <p className="text-sm text-gray-600">{appointment.specialty}</p>
                            <div className="flex items-center mt-2 text-sm text-gray-500">
                              <Calendar className="h-4 w-4 mr-1" />
                              <span>{appointment.date} at {appointment.time}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              appointment.status === 'confirmed' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {appointment.status}
                            </span>
                            <p className="text-sm text-gray-600 mt-1">{appointment.type}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No upcoming appointments</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Notifications</h2>
                  <Bell className="h-5 w-5 text-gray-400" />
                </div>
              </div>
              <div className="p-6">
                {notifications.length > 0 ? (
                  <div className="space-y-4">
                    {notifications.slice(0, 5).map(notification => (
                      <div 
                        key={notification.id} 
                        className={`p-4 rounded-lg border ${
                          notification.type === 'approved' ? 'border-green-200 bg-green-50' :
                          notification.type === 'rejected' ? 'border-red-200 bg-red-50' :
                          notification.type === 'rescheduled' ? 'border-blue-200 bg-blue-50' :
                          'border-gray-200 bg-gray-50'
                        } ${!notification.read ? 'border-l-4 border-l-blue-500' : ''}`}
                      >
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0">
                            {notification.type === 'approved' ? (
                              <CheckCircle className="h-5 w-5 text-green-600" />
                            ) : notification.type === 'rejected' ? (
                              <XCircle className="h-5 w-5 text-red-600" />
                            ) : notification.type === 'rescheduled' ? (
                              <Calendar className="h-5 w-5 text-blue-600" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-gray-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                              {notification.title}
                            </p>
                            <p className="text-sm text-gray-600 mt-1">
                              {notification.message}
                            </p>
                            <p className="text-xs text-gray-500 mt-2">
                              {new Date(notification.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                    <Link 
                      to="/notifications" 
                      className="block text-center text-blue-600 hover:text-blue-700 text-sm font-medium mt-4"
                    >
                      View all notifications
                    </Link>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No notifications</p>
                    <p className="text-sm text-gray-400 mt-1">You'll see updates here</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          {/* Health Metrics */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Health Metrics</h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-2 gap-4">
                  {healthMetrics.map((metric, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center">
                        <metric.icon className="h-6 w-6 text-blue-600 mr-3" />
                        <div>
                          <p className="text-sm text-gray-600">{metric.label}</p>
                          <p className="font-semibold text-gray-900">{metric.value}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Messages */}
          <div className="lg:col-span-2">
            <Link to="/messages" className="block bg-white rounded-lg shadow hover:shadow-md transition-shadow">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">Recent Messages</h2>
                  <span className="text-blue-600 hover:text-blue-700 text-sm font-medium">Open</span>
                </div>
              </div>
              <div className="p-6">
                <div className="text-center py-6">
                  <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Go to your conversations</p>
                </div>
              </div>
            </Link>
            
            {/* Quick Health Tips */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6 mt-6">
              <div className="flex items-center mb-4">
                <Bell className="h-6 w-6 text-blue-600 mr-2" />
                <h3 className="font-semibold text-gray-900">Health Tip</h3>
              </div>
              <p className="text-gray-700 text-sm">
                Remember to stay hydrated! Aim for 8 glasses of water daily to maintain optimal health.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
