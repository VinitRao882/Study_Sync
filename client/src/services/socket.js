import { io } from 'socket.io-client';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io('/', {
      autoConnect: true,
      reconnection: true
    });
  }
  return socket;
};

export const joinSessionRoom = (sessionId) => {
  const s = getSocket();
  s.emit('join_room', sessionId);
};

export const leaveSessionRoom = (sessionId) => {
  const s = getSocket();
  s.emit('leave_room', sessionId);
};
