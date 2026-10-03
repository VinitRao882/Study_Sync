const express = require('express');
const router = express.Router();
const Reliability = require('../models/Reliability');
const auth = require('../middleware/auth');

// GET /api/reliability - Get logged-in user's reliability score & transaction ledger
router.get('/', auth, async (req, res) => {
  try {
    let reliability = await Reliability.findOne({ user: req.user._id });
    if (!reliability) {
      reliability = new Reliability({ user: req.user._id, score: 70 });
      await reliability.save();
    }
    res.json(reliability);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reliability record', details: err.message });
  }
});

// GET /api/reliability/:userId - Get reliability for a specific user ID
router.get('/:userId', async (req, res) => {
  try {
    const reliability = await Reliability.findOne({ user: req.params.userId });
    if (!reliability) {
      return res.status(404).json({ error: 'Reliability record not found' });
    }
    res.json(reliability);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reliability record', details: err.message });
  }
});

// POST /api/reliability/ghost-penalty - Apply ghosting penalty (-15 points)
router.post('/ghost-penalty', auth, async (req, res) => {
  try {
    const reliability = await Reliability.findOne({ user: req.user._id });
    if (!reliability) return res.status(404).json({ error: 'Reliability record not found' });

    await reliability.addTransaction('Ghosted Session (No-show / No cancellation)', -15);
    res.json({
      message: 'Ghosting penalty applied: -15 Reliability points deducted',
      score: reliability.score,
      tier: reliability.tier
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to apply ghost penalty', details: err.message });
  }
});

module.exports = router;
