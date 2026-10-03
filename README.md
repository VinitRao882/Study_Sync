# StudySync | Multi-Factor Study Buddy Finder & Anti-Ghosting Platform

## 1. UI Redesign & Simplification (Vanilla MVP)
The prototype in [`index.html`](file:///c:/Users/91902/Desktop/StudySync/index.html) has been streamlined from a hackathon pitch demo into a clean, intuitive MVP:
- **Removed the Sticky Top Demo Rig**: Eliminated simulator penalty/checkin toggles and presentation clutter.
- **Streamlined Navigation Bar**: Set to `sticky top-0` with only the core product views:
  1. `Dashboard & Matches`
  2. `Study Persona Quiz`
  3. `Collaboration Room`
- **Removed Split-Screen Judge Demo**: Removed SRS Section 5 pitch window, centering user attention on the **Reliability Gauge**, active persona, and finding accountability study buddies.

---

## 2. MERN Stack Integration Architecture

```
StudySync/
├── index.html                 # Streamlined Vanilla HTML/Tailwind MVP
├── styles.css                 # Custom glassmorphism stylesheet
│
├── server/                    # Node.js + Express + MongoDB Backend
│   ├── .env                   # Configuration (PORT, MONGODB_URI, JWT_SECRET)
│   ├── package.json
│   ├── server.js              # Express app + Socket.io server
│   ├── seed.js                # Database seeder (Personas, Buddies, Sessions)
│   ├── models/
│   │   ├── User.js            # User demographics, persona, 7-day availability grid (91 slots)
│   │   ├── Reliability.js     # Score (default 70), tier calculation, audit ledger
│   │   └── Session.js         # Active study rooms, checklist tasks, chat, Pomodoro
│   ├── routes/
│   │   ├── auth.js            # JWT Register, Login, Me, Profile calibration
│   │   ├── matching.js        # 40/40/20 Weighted Compatibility Engine & Anti-Ghosting filter
│   │   ├── sessions.js        # Collab rooms, task toggling (+2 pts), check-ins (+5 pts), cancel (-5 pts)
│   │   └── reliability.js     # Reliability score queries and transaction history
│   ├── middleware/
│   │   └── auth.js            # JWT Bearer token verification
│   └── utils/
│       └── matchingAlgorithm.js # Vector computation (Schedule, Goal, Study Style)
│
└── client/                    # React 18 + Vite + Tailwind CSS Frontend
    ├── package.json
    ├── vite.config.js         # Proxy configuration for /api and /socket.io
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── App.jsx            # Main view coordinator
        ├── index.css          # Glassmorphic UI styles, gauge styles, vector bars
        ├── store/
        │   └── useStore.js    # Zustand global state (user, matches, sessions, modals)
        ├── services/
        │   ├── api.js         # Axios HTTP client with JWT interceptor
        │   └── socket.js      # Socket.io client for real-time room synchronization
        └── components/
            ├── Navbar.jsx               # Streamlined navigation & user tier pill
            ├── ReliabilityGauge.jsx     # SVG semi-circle gauge & accountability needle
            ├── ActivePersonaCard.jsx    # Persona overview & Quiz link
            ├── UpcomingSessionCard.jsx  # Active session countdown & check-in
            ├── MatchFilter.jsx          # Subject filters & Anti-Ghosting toggle
            ├── MatchCard.jsx            # 40/40/20 Vector breakdown progress bars
            ├── PersonaQuiz.jsx          # Persona calibration & 7-day availability grid
            ├── CollabRoom.jsx           # Synchronized Pomodoro, Checklist & Live Chat
            ├── Heatmap.jsx              # Golden Hour mutual free slots
            ├── Modals/
            │   ├── LedgerModal.jsx      # Audit history modal
            │   ├── InviteModal.jsx      # Session invitation modal
            │   └── CancelModal.jsx      # Anti-ghosting penalty warning modal
            └── Toast.jsx                # Toast alerts
```

---

## 3. MongoDB Mongoose Schemas

### User Schema (`server/models/User.js`)
Captures demographic data, study persona attributes, and a 91-slot boolean array representing the 7-day availability grid (13 hours [9 AM to 9 PM] × 7 days [Mon-Sun]):
```javascript
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  major: { type: String, required: true },
  university: { type: String, default: 'University' },
  avatar: { type: String },
  subject: { type: String, required: true, index: true },
  goal: {
    type: String,
    enum: ['Aggressive Exam Prep', 'Continuous Coding Practice', 'Deep Conceptual Understanding', 'Casual Homework Help'],
    default: 'Aggressive Exam Prep'
  },
  environment: { type: String, enum: ['Quiet Library', 'Buzzing Cafe'], default: 'Quiet Library' },
  pacing: { type: String, enum: ['Pomodoro (25/5)', 'Marathon (90m+)'], default: 'Pomodoro (25/5)' },
  availabilityGrid: { type: [Boolean], default: () => new Array(91).fill(false) },
  reliability: { type: mongoose.Schema.Types.ObjectId, ref: 'Reliability' }
}, { timestamps: true });
```

### Reliability Schema (`server/models/Reliability.js`)
Tracks user's accountability score (default 70) and an immutable audit ledger of all score transactions:
```javascript
const ReliabilitySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  score: { type: Number, required: true, default: 70, min: 0, max: 100 },
  ledger: [{
    action: { type: String, required: true },
    delta: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' }
  }]
});
```

### Session Schema (`server/models/Session.js`)
Manages active study sprint rooms, participants, shared checklist tasks, Pomodoro state, and in-room chat:
```javascript
const SessionSchema = new mongoose.Schema({
  title: { type: String, default: 'Collaborative Study Sprint' },
  subject: { type: String, required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  status: { type: String, enum: ['scheduled', 'active', 'completed', 'cancelled'], default: 'scheduled' },
  checkins: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, checkedInAt: { type: Date, default: Date.now } }],
  tasks: [{
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isCustom: { type: Boolean, default: false }
  }],
  chatMessages: [{ sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, senderName: String, message: String, timestamp: Date }]
});
```

---

## 4. Node.js & Express API Routes

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register new user, password bcrypt hash, initializes Reliability record at 70 pts |
| `POST` | `/api/auth/login` | Login user, issues JWT token |
| `GET` | `/api/auth/me` | Fetch authenticated user profile with reliability ledger |
| `PUT` | `/api/auth/profile` | Calibrate Study Persona Quiz & availability grid |
| `GET` | `/api/matches` | Run 40/40/20 compatibility algorithm with anti-ghosting filtering |
| `GET` | `/api/matches/:userId` | Compute matches for a specific user ID |
| `GET` | `/api/sessions/current` | Get active/scheduled study session |
| `POST` | `/api/sessions` | Create study session room / send study invite |
| `POST` | `/api/sessions/:id/checkin` | Verify check-in within window (+5 Reliability Points) |
| `POST` | `/api/sessions/:id/cancel` | Cancel session (-5 points late cancel if < 2h before session) |
| `POST` | `/api/sessions/:id/tasks` | Add custom checklist item to room |
| `PATCH` | `/api/sessions/:id/tasks/:taskId/toggle` | Toggle task completion (+2 Reliability Points awarded on completion) |
| `GET` | `/api/reliability` | Fetch user's score and transaction ledger history |

---

## 5. Compatibility Matching Algorithm (40/40/20) & Anti-Ghosting Quarantine

The algorithm computes a weighted compatibility vector between the requesting user and candidate peers:
1. **Schedule Overlap (40% Weight - 40 pts max)**:
   - Evaluates intersection between the two 91-slot boolean arrays:
     `overlapCount = userGrid.filter((val, i) => val && candidateGrid[i]).length`
   - Normalizes overlap against peak hours (8+ mutual hours = 40 pts).
2. **Goal Alignment (40% Weight - 40 pts max)**:
   - Identical Goal (`Aggressive Exam Prep` == `Aggressive Exam Prep`): **40 pts**
   - Intensive Compatible Pair (`Exam Prep` + `Continuous Coding`): **34 pts**
   - Conceptual Pair (`Continuous Coding` + `Deep Conceptual`): **30 pts**
   - Goal Mismatch (`Casual Homework` vs `Exam Prep`): **18 pts**
3. **Study Style (20% Weight - 20 pts max)**:
   - Environment Match (`Quiet Library` vs `Buzzing Cafe`): **10 pts** (4 pts if mismatched)
   - Pacing Match (`Pomodoro 25/5` vs `Marathon 90m+`): **10 pts** (4 pts if mismatched)
4. **Anti-Ghosting Filter**:
   - `minAcceptedScore = Math.max(0, user.reliability.score - 10)`
   - Candidates with `candidate.reliability.score < minAcceptedScore` are flagged as **Quarantined Flakes** (`isQuarantined: true`) and hidden from the match feed unless the user explicitly toggles to inspect them.

---

## 6. Real-Time Socket.io Synchronization in Collaboration Room

Paired study partners in the Collaboration Room are synchronized in real-time via Socket.io rooms (`session:${sessionId}`):
- **Pomodoro Timer**: `timer_start`, `timer_pause`, `timer_reset`, `timer_tick` synchronizing timer countdown between both screens.
- **Shared Checklist**: `toggle_task_sync` and `add_task_sync` instantly reflecting checked/added syllabus tasks and triggering reliability updates.
- **Session Chat**: `send_chat` / `receive_chat` delivering instant peer messaging.

---

## 7. How to Run the Application

### Prerequisites
- Node.js (v18+)
- MongoDB running locally at `mongodb://localhost:27017/studysync` (or a MongoDB Atlas connection string)

### Step 1: Start MongoDB
Ensure your MongoDB daemon is running:
```bash
# Example for local MongoDB:
mongod
```

### Step 2: Set Up & Seed the Backend
```bash
cd server
npm install

# Seed the database with personas (Alex, Sarah, David, Maya, Elena, Tyler), ledgers, and sample session:
npm run seed

# Start the Express & Socket.io server (port 5000):
npm start
```

### Step 3: Start the React Frontend
In a new terminal:
```bash
cd client
npm install

# Start Vite dev server (port 5173):
npm run dev
```

Open `http://localhost:5173` in your browser.
- Log in or interact as **Alex Johnson** (Gold Tier, 88 pts).
- Filter matches by course or anti-ghosting threshold.
- Open the **Study Persona Quiz** to change subject, goals, and schedule grid.
- Open the **Collaboration Room** to use the Pomodoro timer, checklist (+2 pts per task), and live chat.
