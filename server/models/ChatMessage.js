const mongoose = require('mongoose');

const ChatMessageSchema = new mongoose.Schema(
  {
    room: {
      type: String,
      required: true,
      index: true
    },
    senderId: {
      type: String,
      default: 'guest'
    },
    senderName: {
      type: String,
      required: true,
      default: 'Student'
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
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('ChatMessage', ChatMessageSchema);
