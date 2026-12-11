const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const { getJwtSecret } = require('./utils/jwtConfig');
const authRoutes = require('./routes/auth');
const matchingRoutes = require('./routes/matching');
const sessionRoutes = require('./routes/sessions');
const reliabilityRoutes = require('./routes/reliability');

// Validate required secrets before booting routes/server
getJwtSecret();

const isProduction = process.env.NODE_ENV === 'production';

const parseAllowedOrigins = () => {
  const devOrigins = isProduction ? [] : ['http://localhost:5173', 'http://127.0.0.1:5173'];
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return new Set([...devOrigins, ...envOrigins]);
};

const allowedOrigins = parseAllowedOrigins();
if (isProduction && allowedOrigins.size === 0) {
  console.warn('[Server] Warning: CLIENT_URL is not set in production; browser cross-origin requests will be rejected by CORS.');
}

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser / same-origin requests with no Origin header (health checks, curl, server calls)
    if (!origin) return callback(null, true);
    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (allowedOrigins.has(normalizedOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS origin not allowed: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
};

const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchingRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/reliability', reliabilityRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'StudySync API',
    dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date()
  });
});

// Configure Socket.io for Real-Time State Synchronization in Collaboration Rooms
const io = new Server(server, {
  cors: corsOptions
});

app.set('io', io);

io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Register user for direct notification channel
  socket.on('register_user', (userId) => {
    if (!userId) return;
    socket.join(`user:${userId}`);
    console.log(`[Socket.io] Socket ${socket.id} joined personal room user:${userId}`);
  });

  // Client-to-client invite transmission (strictly to recipient)
  socket.on('send_invite_signal', (payload) => {
    if (payload && payload.recipientId) {
      socket.to(`user:${payload.recipientId}`).emit('invite_received', payload);
    }
  });

  // Client-to-client invite acceptance
  socket.on('accept_invite_signal', (payload) => {
    if (payload && payload.senderId) {
      socket.to(`user:${payload.senderId}`).emit('invite_accepted_signal', payload);
    }
    if (payload && payload.sessionId) {
      socket.to(`session:${payload.sessionId}`).emit('invite_accepted_signal', payload);
    }
  });

  // Join study session room
  socket.on('join_room', (sessionId) => {
    if (!sessionId) return;
    socket.join(`session:${sessionId}`);
    socket.join(sessionId);
    console.log(`[Socket.io] Socket ${socket.id} joined room: ${sessionId}`);
  });

  // Leave room
  socket.on('leave_room', (sessionId) => {
    if (!sessionId) return;
    socket.leave(`session:${sessionId}`);
    socket.leave(sessionId);
  });

  // Pomodoro Timer Synchronization
  socket.on('timer_start', ({ sessionId, secondsLeft, mode }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('timer_started', { secondsLeft, mode });
  });

  socket.on('timer_pause', ({ sessionId, secondsLeft }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('timer_paused', { secondsLeft });
  });

  socket.on('timer_reset', ({ sessionId, mode, secondsLeft }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('timer_reset', { mode, secondsLeft });
  });

  socket.on('timer_tick', ({ sessionId, secondsLeft }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('timer_ticked', { secondsLeft });
  });

  // Shared Task Checklist Synchronization
  socket.on('toggle_task_sync', ({ sessionId, taskId, completed, completedBy }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('task_toggled', { taskId, completed, completedBy });
  });

  socket.on('add_task_sync', ({ sessionId, task }) => {
    socket.to(`session:${sessionId}`).to(sessionId).emit('task_added', { task });
  });

  // Real-time Chat Messages with MongoDB persistence
  socket.on('send_chat', async ({ sessionId, message, senderName, senderId, timestamp }) => {
    if (!message || !message.trim()) return;
    const cleanMsg = message.trim();
    const chatPayload = {
      sessionId,
      message: cleanMsg,
      senderName: senderName || 'Student',
      senderId: senderId || 'user',
      timestamp: timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Broadcast to other peers in room
    socket.to(`session:${sessionId}`).to(sessionId).emit('receive_chat', chatPayload);

    // Persist to MongoDB ChatMessage
    try {
      const ChatMessage = require('./models/ChatMessage');
      const doc = new ChatMessage({
        room: sessionId,
        senderId: senderId || 'guest',
        senderName: senderName || 'Student',
        message: cleanMsg
      });
      await doc.save();
    } catch (e) {
      console.warn('[Socket DB save note]:', e.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// MongoDB Connection (Production Atlas vs Local Development Fallback)
const PORT = process.env.PORT || 5000;
const localURI = 'mongodb://127.0.0.1:27017/studysync';

const isPlaceholderUri = (uri) =>
  !uri ||
  uri.includes('xxxxx') ||
  uri.includes('<username>') ||
  uri.includes('<password>') ||
  uri.includes('<cluster>');

async function connectDatabase() {
  const configuredURI = process.env.MONGODB_URI && process.env.MONGODB_URI.trim();
  const placeholder = isPlaceholderUri(configuredURI);

  if (isProduction) {
    if (placeholder) {
      throw new Error('FATAL: Valid MONGODB_URI environment variable is required when NODE_ENV is production.');
    }
    console.log('[MongoDB] Connecting to production MongoDB URI...');
    await mongoose.connect(configuredURI, { serverSelectionTimeoutMS: 10000 });
    console.log('[MongoDB] Connected successfully to production MongoDB database.');
    return true;
  }

  // Development: try configured Atlas/custom URI first, otherwise fall back to local MongoDB
  if (!placeholder) {
    try {
      console.log('[MongoDB] Attempting connection to configured MongoDB URI...');
      await mongoose.connect(configuredURI, { serverSelectionTimeoutMS: 5000 });
      console.log('[MongoDB] Connected successfully to Cloud / Configured MongoDB database!');
      return true;
    } catch (err) {
      console.warn(`[MongoDB] Could not connect to configured URI (${err.message}). Falling back to local MongoDB...`);
    }
  } else if (configuredURI) {
    console.warn('[MongoDB] Notice: MONGODB_URI in server/.env uses a placeholder. Falling back to local MongoDB server...');
  }

  try {
    await mongoose.connect(localURI, { serverSelectionTimeoutMS: 5000 });
    console.log('[MongoDB] Connected successfully to local StudySync database at mongodb://127.0.0.1:27017/studysync');
    return true;
  } catch (err) {
    console.error('[MongoDB] Local database connection failed:', err.message);
    return false;
  }
}

async function startServer() {
  const connected = await connectDatabase();

  server.listen(PORT, () => {
    console.log(`[Server] StudySync API running on port ${PORT} (${connected ? 'Database Connected' : 'Offline Mode'})`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Startup failed:', err.message);
  process.exit(1);
});

module.exports = { app, server, io };
