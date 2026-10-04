const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  completed: {
    type: Boolean,
    default: false
  },
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  isCustom: {
    type: Boolean,
    default: false
  },
  pointsAwarded: {
    type: Number,
    default: 0
  }
});

const ChatMessageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderName: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const SessionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Collaborative Study Sprint'
    },
    subject: {
      type: String,
      required: true
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    startTime: {
      type: Date,
      required: true
    },
    endTime: {
      type: Date
    },
    durationMinutes: {
      type: Number,
      default: 90
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'cancelled', 'pending'],
      default: 'scheduled'
    },
    slot: {
      type: String,
      default: 'Upcoming Session'
    },
    note: {
      type: String,
      default: ''
    },
    checkins: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User'
        },
        checkedInAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    tasks: {
      type: [TaskSchema],
      default: [
        { title: 'Review core course theorems & formulas', completed: false, isCustom: false },
        { title: 'Work through active problem set drill', completed: false, isCustom: false },
        { title: 'Compare edge-case solutions & debug together', completed: false, isCustom: false },
        { title: 'Summarize key concepts & review test takeaways', completed: false, isCustom: false }
      ]
    },
    chatMessages: {
      type: [ChatMessageSchema],
      default: []
    },
    pomodoro: {
      mode: {
        type: String,
        enum: ['focus', 'shortBreak', 'longBreak'],
        default: 'focus'
      },
      secondsLeft: {
        type: Number,
        default: 25 * 60
      },
      isRunning: {
        type: Boolean,
        default: false
      }
    },
    endVotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Session', SessionSchema);
