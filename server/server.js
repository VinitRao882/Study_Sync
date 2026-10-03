const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const matchingRoutes = require('./routes/matching');
const sessionRoutes = require('./routes/sessions');
const reliabilityRoutes = require('./routes/reliability');

const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchingRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/reliability', reliabilityRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'StudySync API', timestamp: new Date() });
});

// Configure Socket.io for Real-Time State Synchronization in Collaboration Rooms
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH']
  }
});

io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Join study session room
  socket.on('join_room', (sessionId) => {
    socket.join(`session:${sessionId}`);
    console.log(`[Socket.io] Socket ${socket.id} joined session room: session:${sessionId}`);
  });

  // Leave room
  socket.on('leave_room', (sessionId) => {
    socket.leave(`session:${sessionId}`);
  });

  // Pomodoro Timer Synchronization
  socket.on('timer_start', ({ sessionId, secondsLeft, mode }) => {
    socket.to(`session:${sessionId}`).emit('timer_started', { secondsLeft, mode });
  });

  socket.on('timer_pause', ({ sessionId, secondsLeft }) => {
    socket.to(`session:${sessionId}`).emit('timer_paused', { secondsLeft });
  });

  socket.on('timer_reset', ({ sessionId, mode, secondsLeft }) => {
    socket.to(`session:${sessionId}`).emit('timer_reset', { mode, secondsLeft });
  });

  socket.on('timer_tick', ({ sessionId, secondsLeft }) => {
    socket.to(`session:${sessionId}`).emit('timer_ticked', { secondsLeft });
  });

  // Shared Task Checklist Synchronization
  socket.on('toggle_task_sync', ({ sessionId, taskId, completed, completedBy }) => {
    socket.to(`session:${sessionId}`).emit('task_toggled', { taskId, completed, completedBy });
  });

  socket.on('add_task_sync', ({ sessionId, task }) => {
    socket.to(`session:${sessionId}`).emit('task_added', { task });
  });

  // Real-time Chat Messages
  socket.on('send_chat', ({ sessionId, message, senderName, senderId, timestamp }) => {
    const chatPayload = {
      message,
      senderName,
      senderId,
      timestamp: timestamp || new Date().toISOString()
    };
    io.in(`session:${sessionId}`).emit('receive_chat', chatPayload);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// MongoDB Connection
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studysync';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('[MongoDB] Connected successfully to StudySync database');
    server.listen(PORT, () => {
      console.log(`[Server] StudySync API running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[MongoDB] Connection error:', err.message);
    // Still run server for development fallback/testing
    server.listen(PORT, () => {
      console.log(`[Server] StudySync API running on port ${PORT} (MongoDB offline)`);
    });
  });

module.exports = { app, server, io };
