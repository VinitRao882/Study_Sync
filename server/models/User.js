const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false
    },
    major: {
      type: String,
      required: true,
      default: 'Computer Science'
    },
    university: {
      type: String,
      default: 'University'
    },
    avatar: {
      type: String,
      default: 'https://api.dicebear.com/7.x/avataaars/svg?seed=student&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf'
    },
    // Persona Profile Attributes
    subject: {
      type: String,
      required: true,
      default: 'Data Structures',
      index: true
    },
    subjects: {
      type: [String],
      default: ['Data Structures', 'Machine Learning', 'Algorithms']
    },
    goal: {
      type: String,
      enum: [
        'Aggressive Exam Prep',
        'Continuous Coding Practice',
        'Deep Conceptual Understanding',
        'Casual Homework Help'
      ],
      default: 'Aggressive Exam Prep'
    },
    environment: {
      type: String,
      enum: ['Quiet Library', 'Buzzing Cafe'],
      default: 'Quiet Library'
    },
    pacing: {
      type: String,
      enum: ['Pomodoro (25/5)', 'Marathon (90m+)'],
      default: 'Pomodoro (25/5)'
    },
    // 7-day weekly availability grid: 13 1-hour time blocks (9 AM - 9 PM) x 7 days = 91 slots
    availabilityGrid: {
      type: [Boolean],
      default: () => new Array(91).fill(false)
    },
    // Reference to the user's reliability record
    reliability: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reliability'
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for count of active available hours
UserSchema.virtual('totalAvailableHours').get(function () {
  if (!this.availabilityGrid || !Array.isArray(this.availabilityGrid)) return 0;
  return this.availabilityGrid.filter(Boolean).length;
});

module.exports = mongoose.model('User', UserSchema);
