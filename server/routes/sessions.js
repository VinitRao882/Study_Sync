const express = require('express');
const router = express.Router();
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
    const { partnerId, subject, title, startTime, slot } = req.body;

    const start = startTime ? new Date(startTime) : new Date(Date.now() + 12 * 60 * 1000); // Default in 12 mins
    const end = new Date(start.getTime() + 90 * 60 * 1000); // 90 min session

    const participants = [req.user._id];
    if (partnerId) participants.push(partnerId);

    const session = new Session({
      title: title || `${subject || req.user.subject} Study Sprint`,
      subject: subject || req.user.subject,
      participants,
      startTime: start,
      endTime: end,
      status: 'active',
      tasks: [
        { title: `Review ${subject || req.user.subject} core problem sets`, completed: false },
        { title: 'Drill algorithm edge cases & time complexity', completed: false },
        { title: 'Review lecture notes & verify proofs', completed: false },
        { title: 'Complete practice mock exam questions', completed: false }
      ]
    });

    await session.save();

    const populatedSession = await Session.findById(session._id).populate('participants', 'name email avatar major subject');
    res.status(201).json(populatedSession);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create study session', details: err.message });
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

// PATCH /api/sessions/:id/tasks/:taskId/toggle - Toggle task and award +2 Reliability Points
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
        await reliability.addTransaction(
          `Completed Task: "${task.title}"`,
          2,
          session._id
        );
        scoreUpdated = true;
      }
    } else {
      task.completedBy = null;
      task.completedAt = null;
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

module.exports = router;
