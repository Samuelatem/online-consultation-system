import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { 
  Stethoscope, 
  User, 
  Users,
  Calendar, 
  MessageCircle, 
  ChevronDown, 
  LogOut,
  Settings,
  CreditCard,
  LayoutDashboard
} from 'lucide-react';

const Header = () => {
  const { user, logout, isAuthenticated, isDoctor, isAdmin } = useAuth();
  const { on, off } = useSocket();
  const navigate = useNavigate();
  const [showMessages, setShowMessages] = useState(false);
  const [recentMessages, setRecentMessages] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Fetch recent messages
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        if (!isAuthenticated) return;
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const roleParam = isDoctor ? 'doctor' : (isAdmin ? 'admin' : 'patient');
        const url = `${base}/api/messages?for=${roleParam}&limit=5`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('failed');
        const data = await res.json();
        let list = Array.isArray(data) ? data : [];
        if (list.length === 0) {
          list = [
            { id: 'm1', patientName: 'Jane Tabi', text: 'Thank you for the last consultation. I have a quick question about the dosage.', time: '09:15 AM', unread: true, threadId: 'demo1' },
            { id: 'm2', patientName: 'Etta Mary', text: 'Uploaded the lab results. Please advise next steps.', time: 'Yesterday', unread: false, threadId: 'demo2' },
          ];
        }
        setRecentMessages(list);
        const unread = list.filter(m => m.unread).length;
        setUnreadCount(unread);
      } catch {
        // Fallback to sample messages when API not available
        const list = [
          { id: 'm1', patientName: 'Jane Tabi', text: 'Thank you for the last consultation. I have a quick question about the dosage.', time: '09:15 AM', unread: true, threadId: 'demo1' },
          { id: 'm2', patientName: 'Etta Mary', text: 'Uploaded the lab results. Please advise next steps.', time: 'Yesterday', unread: false, threadId: 'demo2' },
        ];
        setRecentMessages(list);
        setUnreadCount(list.filter(m => m.unread).length);
      }
    };
    fetchMessages();
  }, [isAuthenticated, isDoctor, isAdmin]);

  // Socket updates for new messages
  useEffect(() => {
    const handler = (msg) => {
      setRecentMessages(prev => [{ ...msg, unread: true }, ...prev].slice(0, 5));
      setUnreadCount(c => c + 1);
    };
    on && on('message:new', handler);
    return () => { off && off('message:new', handler); };
  }, [on, off]);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (!dropdownRef.current) return;
      if (!dropdownRef.current.contains(e.target)) setShowMessages(false);
    };
    if (showMessages) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showMessages]);

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Stethoscope className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">MedConsult</span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <>
                    <Link 
                      to="/admin/dashboard" 
                      className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>Admin</span>
                    </Link>
                    <Link 
                      to="/admin/doctors" 
                      className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                    >
                      <Stethoscope className="h-4 w-4" />
                      <span>Doctors</span>
                    </Link>
                    <Link 
                      to="/admin/patients" 
                      className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                    >
                      <Users className="h-4 w-4" />
                      <span>Patients</span>
                    </Link>
                    <Link 
                      to="/admin/consultations" 
                      className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                    >
                      <Calendar className="h-4 w-4" />
                      <span>Consultations</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link 
                      to={isDoctor ? "/doctor/dashboard" : "/patient/dashboard"} 
                      className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                    >
                      <User className="h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                    {isDoctor ? (
                      <>
                        <Link 
                          to="/doctor/patients" 
                          className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                        >
                          <Users className="h-4 w-4" />
                          <span>Patients</span>
                        </Link>
                        <Link 
                          to="/doctor/schedule" 
                          className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                        >
                          <Calendar className="h-4 w-4" />
                          <span>Schedule</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link 
                          to="/appointments" 
                          className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                        >
                          <Calendar className="h-4 w-4" />
                          <span>Appointments</span>
                        </Link>
                      </>
                    )}
                    <div className="relative" ref={dropdownRef}>
                      <button
                        type="button"
                        onClick={() => setShowMessages(s => !s)}
                        className="text-gray-700 hover:text-blue-600 flex items-center space-x-1 relative"
                        aria-haspopup="true"
                        aria-expanded={showMessages}
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Messages</span>
                        {unreadCount > 0 && (
                          <span className="ml-2 inline-flex items-center justify-center text-[10px] leading-none font-semibold rounded-full bg-red-600 text-white px-1.5 py-0.5">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                      {showMessages && (
                        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-md shadow-lg z-50">
                          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
                            <span className="text-sm font-semibold text-gray-900">Recent Messages</span>
                            <Link to="/messages" className="text-xs text-blue-600 hover:text-blue-700">View all</Link>
                          </div>
                          <div className="max-h-80 overflow-auto divide-y">
                            {recentMessages.length === 0 ? (
                              <div className="p-4 text-sm text-gray-500">No messages</div>
                            ) : (
                              recentMessages.map(m => (
                                <Link
                                  key={m.id || `${m.senderId}-${m.createdAt}`}
                                  to={`/messages?thread=${encodeURIComponent(m.threadId || m.senderId || '')}`}
                                  className="block p-3 hover:bg-gray-50"
                                  onClick={() => setShowMessages(false)}
                                >
                                  <div className="flex items-start justify-between">
                                    <div className="pr-2">
                                      <p className="text-sm font-medium text-gray-900 truncate">{m.patientName || m.senderName || 'Patient'}</p>
                                      <p className="text-xs text-gray-600 truncate">{m.text || m.message || ''}</p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      {m.unread && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
                                      <span className="text-[10px] text-gray-500">{m.time || (m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : '')}</span>
                                    </div>
                                  </div>
                                </Link>
                              ))
                            )}
                          </div>
                          <div className="p-2 bg-gray-50 text-right">
                            <Link to="/messages" className="text-xs text-blue-600 hover:text-blue-700" onClick={() => setShowMessages(false)}>Go to Messages</Link>
                          </div>
                        </div>
                      )}
                    </div>
                    {!isDoctor && (
                      <Link 
                        to="/payment-history"
                        className="text-gray-700 hover:text-blue-600 flex items-center space-x-1"
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>Payment History</span>
                      </Link>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                <Link to="/find-doctors" className="text-gray-700 hover:text-blue-600">
                  Find Doctors
                </Link>
                <Link to="/how-it-works" className="text-gray-700 hover:text-blue-600">
                  How it Works
                </Link>
                <Link to="/about" className="text-gray-700 hover:text-blue-600">
                  About
                </Link>
              </>
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                {/* Always-visible Sign Out button */}
                <button 
                  onClick={handleLogout}
                  className="hidden md:inline-flex items-center space-x-1 text-gray-700 hover:text-blue-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link 
                  to="/login" 
                  className="text-gray-700 hover:text-blue-600 font-medium"
                >
                  Sign In
                </Link>
                <Link 
                  to="/register" 
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
