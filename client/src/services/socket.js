import { io } from 'socket.io-client';

let socket = null;
let currentRoomId = null;

export const getSocket = () => {
  if (!socket) {
    const serverUrl =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:5000'
        : window.location.origin;

    socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1000
    });

    socket.on('connect', () => {
      console.log('[Socket.io] Connected successfully. ID:', socket.id);
      if (currentRoomId) {
        socket.emit('join_room', currentRoomId);
      }
    });

    socket.on('disconnect', (reason) => {
      console.warn('[Socket.io] Disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('[Socket.io] Connection error:', err.message);
    });
  }
  return socket;
};

export const joinSessionRoom = (sessionId) => {
  currentRoomId = sessionId;
  const s = getSocket();
  if (s.connected) {
    s.emit('join_room', sessionId);
  } else {
    s.once('connect', () => {
      s.emit('join_room', sessionId);
    });
  }
};

export const leaveSessionRoom = (sessionId) => {
  if (currentRoomId === sessionId) {
    currentRoomId = null;
  }
  const s = getSocket();
  s.emit('leave_room', sessionId);
};
