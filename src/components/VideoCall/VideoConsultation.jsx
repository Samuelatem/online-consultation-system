import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import io from 'socket.io-client';
import Peer from 'simple-peer';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Phone, 
  PhoneOff,
  MessageCircle,
  Settings,
  Monitor,
  User,
  Clock,
  FileText
} from 'lucide-react';
import toast from 'react-hot-toast';

const VideoConsultation = () => {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user, isDoctor } = useAuth();
  
  // Video/Audio states
  const [stream, setStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [roomReady, setRoomReady] = useState(false);
  const [initiator, setInitiator] = useState(false);
  
  // UI states
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [consultationStartTime, setConsultationStartTime] = useState(null);
  const [duration, setDuration] = useState(0);
  
  // Refs
  const localVideoRef = useRef();
  const remoteVideoRef = useRef();
  const peerRef = useRef();
  const socketRef = useRef();
  
  // Appointment info from API
  const [appointment, setAppointment] = useState(null);

  useEffect(() => {
    initializeMedia();
    // Load appointment details from API
    const loadAppointment = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const res = await fetch(`${base}/api/appointments/${appointmentId}`);
        if (!res.ok) throw new Error('Failed to load appointment');
        const data = await res.json();
        setAppointment({
          id: data.id,
          doctorId: data.doctorId, // Profile ID
          patientId: data.patientId, // Profile ID
          doctorName: data.doctor?.user?.name || 'Doctor',
          patientName: data.patient?.user?.name || 'Patient',
          doctor: {
            userId: data.doctor?.user?.id || data.doctor?.userId
          },
          patient: {
            userId: data.patient?.user?.id || data.patient?.userId
          },
          date: new Date(data.date).toLocaleDateString(),
          time: data.timeLabel,
          reason: data.reason
        });
      } catch {
        // Fallback minimal context
        setAppointment({
          id: appointmentId,
          doctorId: null,
          patientId: null,
          doctorName: isDoctor ? user?.name : 'Doctor',
          patientName: isDoctor ? 'Patient' : user?.name,
          date: new Date().toLocaleDateString(),
          time: '10:00 AM',
          reason: 'Consultation'
        });
      }
    };
    loadAppointment();
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    let interval;
    if (consultationStartTime) {
      interval = setInterval(() => {
        setDuration(Math.floor((Date.now() - consultationStartTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [consultationStartTime]);

  const initializeMedia = async () => {
    try {
      console.log('Requesting camera and microphone access...');
      
      // Request permissions with constraints
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true
        }
      });
      
      console.log('Media access granted:', mediaStream.getTracks().map(t => t.kind));
      setStream(mediaStream);
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = mediaStream;
      }
      
      toast.success('Camera and microphone ready');
    } catch (error) {
      console.error('Error accessing media devices:', error);
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error('Please allow camera and microphone access in your browser settings', {
          duration: 5000
        });
      } else if (error.name === 'NotFoundError') {
        toast.error('No camera or microphone found. Please connect devices.');
      } else {
        toast.error('Unable to access camera/microphone: ' + error.message);
      }
    }
  };

  // Use main API server for signaling (same as Socket.IO server)
  const SIGNALING_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

  // Connect to signaling server and join room
  useEffect(() => {
    console.log('Connecting to signaling server:', SIGNALING_URL);
    const socket = io(SIGNALING_URL, { 
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Connected to signaling server');
      socket.emit('room:join', { roomId: String(appointmentId), user: { id: user?.id, name: user?.name, isDoctor } });
      console.log('📍 Joined room:', appointmentId);
    });

    socket.on('room:ready', () => {
      console.log('✅ Room ready');
      setRoomReady(true);
    });

    socket.on('room:size', ({ size }) => {
      console.log('👥 Room size:', size);
      // First to join becomes non-initiator; when second joins, initiator will start
      setInitiator(size === 2 && isDoctor); // let doctor be initiator when both present
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Signaling connection error:', error);
      toast.error('Connection error. Retrying...');
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from signaling:', reason);
    });

    socket.on('signal', ({ data }) => {
      if (peerRef.current) {
        peerRef.current.signal(data);
      }
    });

    socket.on('chat:message', (payload) => {
      setChatMessages(prev => [...prev, { id: Date.now(), sender: payload.from?.name || 'Peer', text: payload.message, timestamp: new Date(payload.ts).toLocaleTimeString(), isDoctor: !!payload.from?.isDoctor }]);
    });

    return () => {
      socket.disconnect();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  // Load previous messages from API
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const res = await fetch(`${base}/api/messages?appointmentId=${appointmentId}`);
        if (!res.ok) return;
        const msgs = await res.json();
        setChatMessages(msgs.map(m => ({
          id: m.id,
          sender: m.sender?.name || 'User',
          text: m.text,
          timestamp: new Date(m.createdAt).toLocaleTimeString(),
          isDoctor: false
        })));
      } catch {}
    };
    loadMessages();
  }, [appointmentId]);

  const startCall = () => {
    if (!stream) {
      toast.error('No media stream');
      return;
    }
    setIsConnecting(true);
    setConsultationStartTime(Date.now());

    // Create peer
    const peer = new Peer({ initiator, trickle: false, stream });
    peerRef.current = peer;

    peer.on('signal', data => {
      socketRef.current?.emit('signal', { roomId: String(appointmentId), data });
    });

    peer.on('stream', remote => {
      setRemoteStream(remote);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remote;
      setIsConnecting(false);
      setIsCallActive(true);
      toast.success('Connected to consultation');
    });

    peer.on('error', err => {
      // eslint-disable-next-line no-console
      console.error('Peer error', err);
      toast.error('Call error: ' + err.message);
      setIsConnecting(false);
    });
  };

  const endCall = () => {
    setIsCallActive(false);
    setConsultationStartTime(null);
    setDuration(0);
    cleanup();
    toast.success('Consultation ended');
    navigate('/appointments');
  };

  const toggleVideo = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  const sendMessage = async () => {
    if (newMessage.trim()) {
      const message = newMessage.trim();
      const ts = new Date().toLocaleTimeString();
      setChatMessages(prev => [...prev, { id: Date.now(), sender: user?.name, text: message, timestamp: ts, isDoctor }]);
      socketRef.current?.emit('chat:message', { roomId: String(appointmentId), message, from: { name: user?.name, isDoctor } });
      setNewMessage('');

      // Persist to API (best-effort)
      try {
        const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
        const senderId = user?.id;
        
        // Get receiver USER ID (not profile ID)
        // appointment has doctorId/patientId which are profile IDs
        // We need the user IDs from the nested user objects
        let receiverId;
        if (isDoctor && appointment?.patient?.userId) {
          receiverId = appointment.patient.userId;
        } else if (!isDoctor && appointment?.doctor?.userId) {
          receiverId = appointment.doctor.userId;
        }
        
        if (senderId && receiverId) {
          console.log('Saving message to API:', { appointmentId, senderId, receiverId });
          await fetch(`${base}/api/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              appointmentId: Number(appointmentId),
              senderId,
              receiverId,
              text: message
            })
          });
        } else {
          console.warn('Cannot save message: missing sender or receiver ID');
        }
      } catch (err) {
        console.error('Failed to save message:', err);
      }
    }
  };

  const cleanup = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    if (peerRef.current) {
      peerRef.current.destroy();
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Header */}
      <div className="bg-gray-800 text-white p-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <User className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-semibold">
              {isDoctor ? appointment?.patientName : appointment?.doctorName}
            </h1>
            <p className="text-sm text-gray-300">
              {appointment?.reason || 'Consultation'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {consultationStartTime && (
            <div className="flex items-center space-x-2 bg-gray-700 px-3 py-1 rounded">
              <Clock className="h-4 w-4" />
              <span className="text-sm">{formatDuration(duration)}</span>
            </div>
          )}
          
          <div className={`px-3 py-1 rounded text-sm ${
            isCallActive 
              ? 'bg-green-600 text-white' 
              : isConnecting 
              ? 'bg-yellow-600 text-white'
              : 'bg-gray-600 text-gray-300'
          }`}>
            {isCallActive ? 'Connected' : isConnecting ? 'Connecting...' : 'Not Connected'}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Area */}
        <div className={`flex-1 relative ${showChat ? 'mr-80' : ''}`}>
          {/* Remote Video */}
          <div className="absolute inset-0 bg-gray-800">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center text-white">
                  <div className="w-24 h-24 bg-gray-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <User className="h-12 w-12" />
                  </div>
                  <p className="text-lg">
                    {isCallActive 
                      ? `${isDoctor ? appointment?.patientName : appointment?.doctorName}`
                      : 'Waiting to connect...'
                    }
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Local Video */}
          <div className="absolute bottom-4 right-4 w-48 h-36 bg-gray-700 rounded-lg overflow-hidden">
            {stream && isVideoEnabled ? (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-600">
                <User className="h-12 w-12 text-white" />
              </div>
            )}
            <div className="absolute bottom-2 left-2 text-white text-xs bg-black bg-opacity-50 px-2 py-1 rounded">
              You
            </div>
          </div>

          {/* Controls */}
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
            <div className="flex items-center space-x-4 bg-gray-800 bg-opacity-90 px-6 py-3 rounded-full">
              <button
                onClick={toggleAudio}
                className={`p-3 rounded-full ${
                  isAudioEnabled ? 'bg-gray-600 hover:bg-gray-500' : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {isAudioEnabled ? (
                  <Mic className="h-5 w-5 text-white" />
                ) : (
                  <MicOff className="h-5 w-5 text-white" />
                )}
              </button>

              <button
                onClick={toggleVideo}
                className={`p-3 rounded-full ${
                  isVideoEnabled ? 'bg-gray-600 hover:bg-gray-500' : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {isVideoEnabled ? (
                  <Video className="h-5 w-5 text-white" />
                ) : (
                  <VideoOff className="h-5 w-5 text-white" />
                )}
              </button>

              <button
                onClick={() => setShowChat(!showChat)}
                className="p-3 rounded-full bg-gray-600 hover:bg-gray-500"
              >
                <MessageCircle className="h-5 w-5 text-white" />
              </button>

              {!isCallActive && !isConnecting ? (
                <button
                  onClick={startCall}
                  className="p-3 rounded-full bg-green-600 hover:bg-green-500"
                >
                  <Phone className="h-5 w-5 text-white" />
                </button>
              ) : (
                <button
                  onClick={endCall}
                  className="p-3 rounded-full bg-red-600 hover:bg-red-500"
                >
                  <PhoneOff className="h-5 w-5 text-white" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Chat</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === user?.name ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs px-3 py-2 rounded-lg ${
                      message.sender === user?.name
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{message.text}</p>
                    <p className="text-xs opacity-75 mt-1">{message.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={sendMessage}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Doctor Tools (if doctor) */}
      {isDoctor && isCallActive && (
        <div className="bg-gray-800 text-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Consultation Tools</h3>
            <div className="flex space-x-2">
              <button className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                Notes
              </button>
              <button className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                Prescription
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoConsultation;
