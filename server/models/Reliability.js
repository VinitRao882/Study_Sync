const mongoose = require('mongoose');

const LedgerEntrySchema = new mongoose.Schema({
  action: {
    type: String,
    required: true
  },
  delta: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    default: null
  }
});

const ReliabilitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    score: {
      type: Number,
      required: true,
      default: 70,
      min: 0,
      max: 100
    },
    ledger: {
      type: [LedgerEntrySchema],
      default: [
        {
          action: 'Initial Baseline Verification',
          delta: 70,
          timestamp: new Date()
        }
      ]
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Tier Classification Virtual
ReliabilitySchema.virtual('tier').get(function () {
  const score = this.score;
  if (score >= 95) return 'Diamond';
  if (score >= 80) return 'Gold';
  if (score >= 60) return 'Silver';
  return 'Bronze';
});

// Tier Color Virtual
ReliabilitySchema.virtual('tierColor').get(function () {
  const score = this.score;
  if (score >= 95) return '#38bdf8'; // Diamond Cyan
  if (score >= 80) return '#f59e0b'; // Gold Amber
  if (score >= 60) return '#94a3b8'; // Silver Slate
  return '#cd7f32'; // Bronze Bronze
});

// Anti-Ghosting Minimum Quarantine Threshold Virtual (score - 10)
ReliabilitySchema.virtual('quarantineThreshold').get(function () {
  return Math.max(0, this.score - 10);
});

// Instance method to safely add transaction and update score
ReliabilitySchema.methods.addTransaction = async function (action, delta, sessionId = null) {
  const newScore = Math.max(0, Math.min(100, this.score + delta));
  this.score = newScore;
  this.ledger.unshift({
    action,
    delta,
    timestamp: new Date(),
    sessionId
  });
  return this.save();
};

module.exports = mongoose.model('Reliability', ReliabilitySchema);
