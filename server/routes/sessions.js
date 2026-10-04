const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Session = require('../models/Session');
const Reliability = require('../models/Reliability');
const auth = require('../middleware/auth');

// GET /api/sessions/current - Fetch the user's latest active or scheduled session
router.get('/current', auth, async (req, res) => {
  try {
    const session = await Session.findOne({
      participants: req.user._id,
      status: { $in: ['scheduled', 'active'] }
    })
      .populate('participants', 'name email avatar major subject reliability')
      .populate('tasks.completedBy', 'name avatar');

    res.json(session || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch current study session', details: err.message });
  }
});

// GET /api/sessions/:id - Get session details
router.get('/:id', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('participants', 'name email avatar major subject reliability')
      .populate('tasks.completedBy', 'name avatar');

    if (!session) {
      return res.status(404).json({ error: 'Study session not found' });
    }

    res.json(session);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch study session', details: err.message });
  }
});

// POST /api/sessions - Create study session / invite
router.post('/', auth, async (req, res) => {
  try {
    const { partnerId, subject, title, startTime, slot, note } = req.body;

    const start = startTime ? new Date(startTime) : new Date(Date.now() + 12 * 60 * 1000); // Default in 12 mins
    const end = new Date(start.getTime() + 90 * 60 * 1000); // 90 min session

    const participants = [req.user._id];
    if (partnerId && partnerId.toString() !== req.user._id.toString()) {
      participants.push(partnerId);
    }

    const session = new Session({
      title: title || `${subject || req.user.subject} Study Sprint`,
      subject: subject || req.user.subject,
      participants,
      startTime: start,
      endTime: end,
      slot: slot || 'Immediate Study Sprint',
      note: note || '',
      status: partnerId ? 'pending' : 'active',
      tasks: [
        { title: `Review ${subject || req.user.subject} core problem sets`, completed: false },
        { title: 'Drill problem edge cases & time complexity', completed: false },
        { title: 'Review lecture notes & verify proofs', completed: false },
        { title: 'Complete practice mock questions', completed: false }
      ]
    });

    await session.save();

    const populatedSession = await Session.findById(session._id)
      .populate('participants', 'name email avatar major subject reliability');

    // Real-time Socket.io Notification ONLY to Target Recipient
    const io = req.app.get('io');
    if (io && partnerId) {
      const invitePayload = {
        sessionId: session._id,
        session: populatedSession,
        senderId: req.user._id,
        senderName: req.user.name,
        senderAvatar: req.user.avatar,
        recipientId: partnerId,
        subject: session.subject,
        title: session.title,
        slot: session.slot,
        note: session.note
      };
      // Send ONLY to the specific user's notification channel!
      io.to(`user:${partnerId}`).emit('invite_received', invitePayload);
    }

    res.status(201).json(populatedSession);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create study session', details: err.message });
  }
});

// GET /api/sessions/invitations/pending - Fetch pending invitations received by user
router.get('/invitations/pending', auth, async (req, res) => {
  try {
    const sessions = await Session.find({
      participants: req.user._id,
      status: 'pending'
    }).populate('participants', 'name email avatar major subject reliability');

    // Only return ones where the user is NOT the sole participant / author
    const incoming = sessions.filter(s => {
      const isCreator = s.participants[0] && s.participants[0]._id.toString() === req.user._id.toString();
      return !isCreator;
    });

    res.json(incoming);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pending invitations', details: err.message });
  }
});

// POST /api/sessions/:id/invite-peer - Invite an additional peer into active collaboration room
router.post('/:id/invite-peer', auth, async (req, res) => {
  try {
    const { partnerId, slot, note } = req.body;
    if (!partnerId) return res.status(400).json({ error: 'Partner ID is required' });

    const session = await Session.findById(req.params.id)
      .populate('participants', 'name email avatar major subject reliability');

    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Add partnerId to participants if not already present
    const alreadyIn = session.participants.some(p => p._id.toString() === partnerId.toString());
    if (!alreadyIn) {
      session.participants.push(partnerId);
      await session.save();
    }

    const populatedSession = await Session.findById(session._id)
      .populate('participants', 'name email avatar major subject reliability');

    // Emit real-time invite ONLY to the invited buddy
    const io = req.app.get('io');
    if (io) {
      const invitePayload = {
        sessionId: session._id,
        session: populatedSession,
        senderId: req.user._id,
        senderName: req.user.name,
        senderAvatar: req.user.avatar,
        recipientId: partnerId,
        subject: session.subject,
        title: session.title,
        slot: slot || session.slot,
        note: note || `Join our group study sprint for ${session.subject}!`
      };
      io.to(`user:${partnerId}`).emit('invite_received', invitePayload);
    }

    res.json({ message: 'Invitation sent to peer', session: populatedSession });
  } catch (err) {
    res.status(500).json({ error: 'Failed to invite peer', details: err.message });
  }
});

// POST /api/sessions/:id/accept - Accept study invite and activate session
router.post('/:id/accept', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('participants', 'name email avatar major subject reliability')
      .populate('tasks.completedBy', 'name avatar');

    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Ensure accepting user is in participants list
    const isAlreadyIn = session.participants.some(p => p._id.toString() === req.user._id.toString());
    if (!isAlreadyIn) {
      session.participants.push(req.user._id);
    }

    session.status = 'active';
    await session.save();

    const io = req.app.get('io');
    if (io) {
      const payload = {
        sessionId: session._id,
        session,
        acceptedByName: req.user.name,
        acceptedById: req.user._id
      };
      // Notify only room participants and session room
      session.participants.forEach(p => {
        io.to(`user:${p._id}`).emit('invite_accepted_signal', payload);
      });
      io.to(`session:${session._id}`).emit('invite_accepted_signal', payload);
    }

    res.json({ message: 'Session accepted successfully', session });
  } catch (err) {
    res.status(500).json({ error: 'Failed to accept invitation', details: err.message });
  }
});

// POST /api/sessions/:id/vote-end - Vote to end session (requires all participants to vote)
router.post('/:id/vote-end', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('participants', 'name email avatar major subject reliability');

    if (!session) return res.status(404).json({ error: 'Session not found' });

    const userIdStr = req.user._id.toString();
    const isParticipant = session.participants.some(p => p._id.toString() === userIdStr);
    if (!isParticipant) {
      return res.status(403).json({ error: 'Only session participants can vote' });
    }

    if (!session.endVotes) session.endVotes = [];
    const hasVoted = session.endVotes.some(v => v.toString() === userIdStr);
    if (!hasVoted) {
      session.endVotes.push(req.user._id);
    }

    const votesCount = session.endVotes.length;
    const totalParticipants = session.participants.length;
    const allVoted = votesCount >= totalParticipants && totalParticipants > 0;

    let pointsAwarded = 0;
    if (allVoted) {
      session.status = 'completed';
      session.endTime = new Date();

      // Award +10 Reliability completion points to all participants
      pointsAwarded = 10;
      for (const p of session.participants) {
        try {
          const rel = await Reliability.findOne({ user: p._id });
          if (rel) {
            await rel.addTransaction(`Session Completed: "${session.title}" (+10 bonus)`, 10, session._id);
          }
        } catch (e) {
          console.warn('Reliability update note:', e.message);
        }
      }
    }

    await session.save();

    const io = req.app.get('io');
    if (io) {
      const votePayload = {
        sessionId: session._id,
        votesCount,
        totalParticipants,
        votedUserIds: session.endVotes,
        allVoted,
        endedByName: req.user.name,
        session
      };

      io.to(`session:${session._id}`).emit('session_vote_update', votePayload);
      session.participants.forEach(p => {
        io.to(`user:${p._id}`).emit('session_vote_update', votePayload);
      });

      if (allVoted) {
        const endedPayload = {
          sessionId: session._id,
          message: 'All participants voted to conclude! Focus sprint completed.',
          bonusPoints: pointsAwarded,
          session
        };
        io.to(`session:${session._id}`).emit('session_ended', endedPayload);
        session.participants.forEach(p => {
          io.to(`user:${p._id}`).emit('session_ended', endedPayload);
        });
      }
    }

    res.json({
      session,
      votesCount,
      totalParticipants,
      allVoted,
      hasVoted: true,
      pointsAwarded
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record vote to end session', details: err.message });
  }
});

// POST /api/sessions/:id/cancel-vote-end - Revoke vote to end session
router.post('/:id/cancel-vote-end', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('participants', 'name email avatar major subject reliability');

    if (!session) return res.status(404).json({ error: 'Session not found' });

    const userIdStr = req.user._id.toString();
    session.endVotes = (session.endVotes || []).filter(v => v.toString() !== userIdStr);
    await session.save();

    const votesCount = session.endVotes.length;
    const totalParticipants = session.participants.length;

    const io = req.app.get('io');
    if (io) {
      const payload = {
        sessionId: session._id,
        votesCount,
        totalParticipants,
        votedUserIds: session.endVotes,
        allVoted: false,
        session
      };
      io.to(`session:${session._id}`).emit('session_vote_update', payload);
      session.participants.forEach(p => {
        io.to(`user:${p._id}`).emit('session_vote_update', payload);
      });
    }

    res.json({ session, votesCount, totalParticipants, allVoted: false, hasVoted: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke vote', details: err.message });
  }
});

// POST /api/sessions/:id/decline - Decline study invite
router.post('/:id/decline', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    session.status = 'cancelled';
    await session.save();

    res.json({ message: 'Session invitation declined', session });
  } catch (err) {
    res.status(500).json({ error: 'Failed to decline invitation', details: err.message });
  }
});

// POST /api/sessions/:id/tasks - Add shared checklist item
router.post('/:id/tasks', auth, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    session.tasks.push({
      title: title.trim(),
      completed: false,
      isCustom: true
    });

    await session.save();
    res.status(201).json({ tasks: session.tasks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add task', details: err.message });
  }
});

// PATCH /api/sessions/:id/tasks/:taskId/toggle - Toggle task and award +2 Reliability Points (or revert -2 on uncheck)
router.patch('/:id/tasks/:taskId/toggle', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const task = session.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    task.completed = !task.completed;
    let scoreUpdated = false;

    if (task.completed) {
      task.completedBy = req.user._id;
      task.completedAt = new Date();

      // Trigger Reliability Score Update (+2 Points)
      const reliability = await Reliability.findOne({ user: req.user._id });
      if (reliability) {
        const prevScore = reliability.score;
        await reliability.addTransaction(
          `Completed Task: "${task.title}"`,
          2,
          session._id
        );
        task.pointsAwarded = reliability.score - prevScore;
        scoreUpdated = true;
      }
    } else {
      task.completedBy = null;
      task.completedAt = null;

      // Revert the exact points awarded when checked (prevents infinite score farming!)
      const ptsToRevert = typeof task.pointsAwarded === 'number' && task.pointsAwarded >= 0 ? task.pointsAwarded : 2;
      const reliability = await Reliability.findOne({ user: req.user._id });
      if (reliability && ptsToRevert > 0) {
        await reliability.addTransaction(
          `Unchecked Task: "${task.title}"`,
          -ptsToRevert,
          session._id
        );
        scoreUpdated = true;
      }
      task.pointsAwarded = 0;
    }

    await session.save();

    const updatedReliability = await Reliability.findOne({ user: req.user._id });

    res.json({
      task,
      tasks: session.tasks,
      scoreUpdated,
      newScore: updatedReliability ? updatedReliability.score : null
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle task', details: err.message });
  }
});

// POST /api/sessions/:id/checkin - Verify Check-in (+5 Points)
router.post('/:id/checkin', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const alreadyCheckedIn = session.checkins.some(c => c.user.toString() === req.user._id.toString());
    if (alreadyCheckedIn) {
      return res.status(400).json({ message: 'User already checked in to this session' });
    }

    session.checkins.push({
      user: req.user._id,
      checkedInAt: new Date()
    });

    // Award +5 Reliability Points for timely check-in
    const reliability = await Reliability.findOne({ user: req.user._id });
    if (reliability) {
      await reliability.addTransaction('Session Check-in on time', 5, session._id);
    }

    await session.save();

    const updatedReliability = await Reliability.findOne({ user: req.user._id });

    res.json({
      message: 'Check-in verified! +5 Reliability points awarded.',
      checkins: session.checkins,
      newScore: updatedReliability ? updatedReliability.score : null
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to verify check-in', details: err.message });
  }
});

// POST /api/sessions/:id/cancel - Cancel session (-5 points late cancel penalty if <2 hrs)
router.post('/:id/cancel', auth, async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    session.status = 'cancelled';
    await session.save();

    // Check penalty timing (<2 hours before session)
    const timeUntilSession = session.startTime.getTime() - Date.now();
    const hoursUntilSession = timeUntilSession / (1000 * 60 * 60);

    let penaltyApplied = false;
    let delta = 0;

    if (hoursUntilSession < 2) {
      delta = -5;
      const reliability = await Reliability.findOne({ user: req.user._id });
      if (reliability) {
        await reliability.addTransaction('Late Session Cancellation (<2h notice)', -5, session._id);
        penaltyApplied = true;
      }
    }

    const updatedReliability = await Reliability.findOne({ user: req.user._id });

    res.json({
      message: penaltyApplied
        ? 'Session cancelled. Late cancellation penalty (-5 pts) applied.'
        : 'Session cancelled without penalty.',
      penaltyApplied,
      newScore: updatedReliability ? updatedReliability.score : null
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel session', details: err.message });
  }
});

const ChatMessage = require('../models/ChatMessage');

// GET /api/sessions/:id/chat - Fetch room chat message history
router.get('/:id/chat', async (req, res) => {
  try {
    const roomId = req.params.id;

    // Check if valid ObjectId session
    if (mongoose.Types.ObjectId.isValid(roomId)) {
      const session = await Session.findById(roomId);
      if (session && session.chatMessages && session.chatMessages.length > 0) {
        return res.json(session.chatMessages);
      }
    }

    // Fallback to ChatMessage collection for room
    const messages = await ChatMessage.find({ room: roomId }).sort({ timestamp: 1 }).limit(100);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve chat messages', details: err.message });
  }
});

// POST /api/sessions/:id/chat - Persist chat message in session or room
router.post('/:id/chat', async (req, res) => {
  try {
    const { message, senderName, senderId } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    const roomId = req.params.id;
    const name = senderName || (req.user ? req.user.name : 'Student');
    const id = senderId || (req.user ? req.user._id : 'guest-' + Date.now());

    // 1. Save in ChatMessage collection
    const chatMsg = new ChatMessage({
      room: roomId,
      senderId: id,
      senderName: name,
      message: message.trim(),
      timestamp: new Date()
    });
    await chatMsg.save();

    // 2. If valid session, also push to session document
    if (mongoose.Types.ObjectId.isValid(roomId)) {
      const session = await Session.findById(roomId);
      if (session) {
        session.chatMessages.push({
          sender: id,
          senderName: name,
          message: message.trim(),
          timestamp: chatMsg.timestamp
        });
        await session.save();
      }
    }

    res.status(201).json(chatMsg);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save chat message', details: err.message });
  }
});

module.exports = router;
