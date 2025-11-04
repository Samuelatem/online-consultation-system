import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { 
  MessageCircle, 
  Send, 
  Search, 
  User, 
  Phone, 
  Video,
  MoreVertical,
  Paperclip,
  Smile
} from 'lucide-react';
// Conversations are derived from appointments in the backend

const Messages = () => {
  const { user, isDoctor } = useAuth();
  const { socket, connected, on, off } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedChat, setSelectedChat] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const messagesEndRef = useRef(null);

  const queryClient = useQueryClient();

  // Load conversations derived from user's appointments
  const { data: conversations = [], isLoading: convLoading } = useQuery({
    queryKey: ['conversations', user?.id, isDoctor ? 'doctor' : 'patient'],
    enabled: !!user?.id,
    queryFn: async () => {
      console.log('Loading conversations for user:', user.id, 'role:', isDoctor ? 'doctor' : 'patient');
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const role = isDoctor ? 'doctor' : 'patient';
      const res = await fetch(`${base}/api/appointments?userId=${user.id}&role=${role}`);
      if (!res.ok) throw new Error('Failed to load appointments');
      const apts = await res.json();
      // Map to conversation entries
      // For each appointment, fetch last message to show preview (best-effort)
      const withPreviews = await Promise.all(
        apts.map(async (apt) => {
          let lastMessage = '';
          let lastMessageTime = '';
          try {
            const mres = await fetch(`${base}/api/messages?appointmentId=${apt.id}`);
            if (mres.ok) {
              const msgs = await mres.json();
              const last = msgs[msgs.length - 1];
              if (last) {
                lastMessage = last.text;
                lastMessageTime = new Date(last.createdAt).toLocaleString();
              }
            }
          } catch {}
          const participantName = isDoctor ? (apt.patient?.user?.name || 'Patient') : (apt.doctor?.user?.name || 'Doctor');
          const specialty = isDoctor ? null : (apt.doctor?.specialty || '');
          
          // Get user IDs from nested user objects
          const doctorUserId = apt.doctor?.user?.id || apt.doctor?.userId;
          const patientUserId = apt.patient?.user?.id || apt.patient?.userId;
          
          return {
            id: apt.id,
            appointmentId: apt.id,
            doctorId: apt.doctorId, // Profile ID
            patientId: apt.patientId, // Profile ID
            doctorUserId, // User ID for messages
            patientUserId, // User ID for messages
            participantId: isDoctor ? apt.patientId : apt.doctorId,
            participantUserId: isDoctor ? patientUserId : doctorUserId, // User ID of other person
            participantName,
            participantRole: isDoctor ? 'patient' : 'doctor',
            specialty,
            lastMessage,
            lastMessageTime,
            unreadCount: 0,
            isOnline: false,
          };
        })
      );
      return withPreviews.sort((a, b) => (b.lastMessageTime || '').localeCompare(a.lastMessageTime || ''));
    }
  });

  // Auto-select conversation if coming from appointments page
  useEffect(() => {
    if (location.state?.appointmentId && conversations.length > 0) {
      const conv = conversations.find(c => c.appointmentId === location.state.appointmentId);
      if (conv) {
        setSelectedChat(conv);
      }
    }
  }, [location.state, conversations]);

  // Join appointment room when selection changes
  useEffect(() => {
    if (!socket || !connected || !selectedChat?.appointmentId) return;
    console.log('Joining appointment room:', selectedChat.appointmentId);
    socket.emit('join', { appointmentId: selectedChat.appointmentId });
  }, [socket, connected, selectedChat?.appointmentId]);

  // Listen for incoming messages and update cache
  useEffect(() => {
    if (!on || !off) return;
    
    console.log('Setting up message listener for appointment:', selectedChat?.appointmentId);
    
    const handler = (msg) => {
      console.log('Received message via socket:', msg);
      // Only process messages for the current appointment
      if (msg.appointmentId !== selectedChat?.appointmentId) {
        console.log('Message not for current chat, ignoring');
        return;
      }
      // Avoid duplicating our optimistic message
      if (msg.senderId === user?.id) {
        console.log('Message from self, ignoring');
        return;
      }
      
      queryClient.setQueryData(['messages', selectedChat.appointmentId], (old = []) => {
        // Skip if already present by id
        if (old.some(m => m.id === msg.id)) {
          console.log('Message already exists, skipping');
          return old;
        }
        console.log('Adding new message to cache');
        return [
          ...old,
          {
            id: msg.id,
            senderId: msg.senderId,
            senderName: msg.sender?.name || 'User',
            text: msg.text,
            timestamp: new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isOwn: msg.senderId === user?.id
          }
        ];
      });
      
      // Show toast notification if not focused on this chat
      toast.success(`New message from ${msg.sender?.name || 'User'}`);
    };
    
    on('message:new', handler);
    return () => {
      off('message:new', handler);
    };
  }, [on, off, selectedChat?.appointmentId, user?.id, queryClient]);

  const filteredConversations = conversations.filter(conv =>
    conv.participantName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    scrollToBottom();
  }, [selectedChat?.appointmentId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load messages for selected chat
  const { data: chatMessages = [], isLoading: msgsLoading } = useQuery({
    queryKey: ['messages', selectedChat?.appointmentId],
    enabled: !!selectedChat?.appointmentId,
    queryFn: async () => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      const res = await fetch(`${base}/api/messages?appointmentId=${selectedChat.appointmentId}`);
      if (!res.ok) throw new Error('Failed to load messages');
      const msgs = await res.json();
      return msgs.map(m => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender?.name || 'User',
        text: m.text,
        timestamp: new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isOwn: m.senderId === user?.id
      }));
    }
  });

  // Send message mutation
  const sendMutation = useMutation({
    mutationFn: async ({ text }) => {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
      
      // Use user IDs, not profile IDs
      const receiverId = selectedChat.participantUserId;
      
      if (!receiverId) {
        console.error('No receiver user ID found in selectedChat:', selectedChat);
        throw new Error('Receiver not found');
      }
      
      const payload = {
        appointmentId: selectedChat.appointmentId,
        senderId: user?.id,
        receiverId,
        text
      };
      
      console.log('Sending message:', payload);
      
      const res = await fetch(`${base}/api/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('Failed to send message:', res.status, errorData);
        throw new Error(errorData.error || 'Failed to send message');
      }
      
      return res.json();
    },
    onSuccess: (data) => {
      console.log('Message sent successfully:', data);
      queryClient.invalidateQueries({ queryKey: ['messages', selectedChat?.appointmentId] });
    },
    onError: (error) => {
      console.error('Send message error:', error);
      toast.error(error.message || 'Failed to send message');
    }
  });

  const sendMessage = () => {
    if (!newMessage.trim() || !selectedChat) return;
    const text = newMessage.trim();
    setNewMessage('');
    // Optimistic UI: update cache
    queryClient.setQueryData(['messages', selectedChat.appointmentId], (old = []) => ([
      ...old,
      {
        id: Date.now(),
        senderId: user?.id,
        senderName: user?.name,
        text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isOwn: true
      }
    ]));
    sendMutation.mutate({ text });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const ConversationItem = ({ conversation }) => (
    <div
      onClick={() => setSelectedChat(conversation)}
      className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 ${
        selectedChat?.id === conversation.id ? 'bg-blue-50 border-r-2 border-r-blue-500' : ''
      }`}
    >
      <div className="flex items-center space-x-3">
        <div className="relative">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="h-6 w-6 text-blue-600" />
          </div>
          {conversation.isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900 truncate">
              {conversation.participantName}
            </h3>
            <span className="text-xs text-gray-500">{conversation.lastMessageTime}</span>
          </div>
          
          {conversation.specialty && (
            <p className="text-sm text-blue-600">{conversation.specialty}</p>
          )}
          
          <div className="flex items-center justify-between mt-1">
            <p className="text-sm text-gray-600 truncate">{conversation.lastMessage}</p>
            {conversation.unreadCount > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-1 min-w-5 text-center">
                {conversation.unreadCount}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const MessageBubble = ({ message }) => (
    <div className={`flex ${message.isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
        message.isOwn 
          ? 'bg-blue-600 text-white' 
          : 'bg-gray-100 text-gray-900'
      }`}>
        <p className="text-sm">{message.text}</p>
        <p className={`text-xs mt-1 ${message.isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
          {message.timestamp}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-[calc(100vh-8rem)]">
          <div className="flex h-full">
            {/* Conversations List */}
            <div className="w-1/3 border-r border-gray-200 flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Messages</h2>
                
                {/* Search */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search conversations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Conversations */}
              <div className="flex-1 overflow-y-auto">
                {filteredConversations.length > 0 ? (
                  filteredConversations.map((conversation) => (
                    <ConversationItem key={conversation.id} conversation={conversation} />
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No conversations found</p>
                  </div>
                )}
              </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
              {selectedChat ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        {selectedChat.isOnline && (
                          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{selectedChat.participantName}</h3>
                        <p className="text-sm text-gray-500">
                          {selectedChat.isOnline ? 'Online' : 'Offline'}
                          {selectedChat.specialty && ` • ${selectedChat.specialty}`}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          toast.success('Audio call feature coming soon!');
                        }}
                        className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-full"
                        title="Audio Call"
                      >
                        <Phone className="h-5 w-5" />
                      </button>
                      <button 
                        onClick={() => {
                          if (selectedChat?.appointmentId) {
                            navigate(`/consultation/${selectedChat.appointmentId}`);
                          }
                        }}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-full"
                        title="Video Call"
                      >
                        <Video className="h-5 w-5" />
                      </button>
                      <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-full">
                        <MoreVertical className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4">
                  {msgsLoading ? (
                    <p className="text-sm text-gray-500">Loading messages...</p>
                  ) : (
                    chatMessages.map((message) => (
                      <MessageBubble key={message.id} message={message} />
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-gray-200">
                  <div className="flex items-center space-x-2">
                    <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-full">
                      <Paperclip className="h-5 w-5" />
                    </button>

                    <div className="flex-1 relative">
                      <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type a message..."
                        rows={1}
                        className="block w-full px-3 py-2 border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-full">
                      <Smile className="h-5 w-5" />
                    </button>

                    <button
                      onClick={sendMessage}
                      disabled={!newMessage.trim()}
                      className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Send className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <MessageCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Select a conversation
                    </h3>
                    <p className="text-gray-600">
                      Choose a conversation from the list to start messaging
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Messages;
