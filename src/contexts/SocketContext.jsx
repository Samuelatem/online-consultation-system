import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext({ socket: null, connected: false, emit: () => {}, on: () => {}, off: () => {} });

export function SocketProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setConnected(false);
      }
      return;
    }

    const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
    const s = io(base, {
      transports: ['websocket'],
      autoConnect: true,
      query: {
        userId: user.id,
        role: user.userType || user.role || 'user'
      }
    });

    socketRef.current = s;

    s.on('connect', () => {
      console.log('✅ Socket connected - User:', user.id);
      setConnected(true);
      
      // Auto-join user's personal room
      s.emit('join', { 
        userId: user.id, 
        userType: user.userType || user.role || 'user' 
      });
    });
    
    s.on('disconnect', () => {
      console.log('❌ Socket disconnected');
      setConnected(false);
    });
    
    s.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    return () => {
      s.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, user]);

  const value = useMemo(() => ({
    socket: socketRef.current,
    connected,
    emit: (event, data) => socketRef.current?.emit(event, data),
    on: (event, cb) => socketRef.current?.on(event, cb),
    off: (event, cb) => socketRef.current?.off(event, cb)
  }), [connected]);

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
