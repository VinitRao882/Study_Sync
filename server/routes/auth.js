const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Reliability = require('../models/Reliability');
const auth = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'studysync_secret_key_super_secure_jwt_2026';

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, major, subject, goal, environment, pacing, availabilityGrid } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email address' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      major: major || 'Computer Science',
      subject: subject || 'Data Structures',
      subjects: [subject || 'Data Structures'],
      goal: goal || 'Aggressive Exam Prep',
      environment: environment || 'Quiet Library',
      pacing: pacing || 'Pomodoro (25/5)',
      availabilityGrid: availabilityGrid || new Array(91).fill(false)
    });

    await newUser.save();

    // Create Initial Reliability Record (Default 70 pts)
    const newReliability = new Reliability({
      user: newUser._id,
      score: 70,
      ledger: [
        {
          action: 'Initial Baseline Verification',
          delta: 70,
          timestamp: new Date()
        }
      ]
    });

    await newReliability.save();
    newUser.reliability = newReliability._id;
    await newUser.save();

    const token = jwt.sign({ id: newUser._id }, JWT_SECRET, { expiresIn: '7d' });

    const userWithReliability = await User.findById(newUser._id).populate('reliability');

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: userWithReliability
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error during registration', details: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password').populate('reliability');
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or credentials' });
    }

    if (!user.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
      await user.save();
    } else {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ error: 'Invalid email or credentials' });
      }
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });

    const userObject = user.toObject();
    delete userObject.password;

    res.json({
      message: 'Login successful',
      token,
      user: userObject
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error during login', details: err.message });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('reliability');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch current user profile' });
  }
});

// PUT /api/auth/profile - Calibrate Persona Quiz
router.put('/profile', auth, async (req, res) => {
  try {
    const { subject, subjects, goal, environment, pacing, availabilityGrid, name, major } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (subject) {
      user.subject = subject.trim();
      if (!user.subjects) user.subjects = [];
      const exists = user.subjects.some(s => s.toLowerCase() === user.subject.toLowerCase());
      if (!exists) {
        user.subjects.push(user.subject);
      }
    }
    if (Array.isArray(subjects)) user.subjects = subjects;
    if (goal) user.goal = goal;
    if (environment) user.environment = environment;
    if (pacing) user.pacing = pacing;
    if (availabilityGrid) user.availabilityGrid = availabilityGrid;
    if (name) user.name = name;
    if (major) user.major = major;

    await user.save();
    const updatedUser = await User.findById(user._id).populate('reliability');

    res.json({
      message: 'Study persona profile updated successfully',
      user: updatedUser
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update study persona profile', details: err.message });
  }
});

// POST /api/auth/subjects - Add a new custom subject
router.post('/subjects', auth, async (req, res) => {
  try {
    const { subject } = req.body;
    if (!subject || !subject.trim()) {
      return res.status(400).json({ error: 'Subject name is required' });
    }

    const trimmed = subject.trim();
    const user = await User.findById(req.user._id).populate('reliability');
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!user.subjects) user.subjects = [];
    const exists = user.subjects.some(s => s.toLowerCase() === trimmed.toLowerCase());
    if (!exists) {
      user.subjects.push(trimmed);
    }
    user.subject = trimmed; // Set as current active subject

    await user.save();
    res.json({ message: 'Subject added successfully', subjects: user.subjects, activeSubject: user.subject, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add subject', details: err.message });
  }
});

// DELETE /api/auth/subjects/:subject - Delete a subject
router.delete('/subjects/:subject', auth, async (req, res) => {
  try {
    const subjectToDelete = decodeURIComponent(req.params.subject).trim();
    const user = await User.findById(req.user._id).populate('reliability');
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (user.subjects) {
      user.subjects = user.subjects.filter(s => s.toLowerCase() !== subjectToDelete.toLowerCase());
    }

    // If current subject was deleted, update to first available or default
    if (user.subject && user.subject.toLowerCase() === subjectToDelete.toLowerCase()) {
      user.subject = user.subjects && user.subjects.length > 0 ? user.subjects[0] : 'General Study';
    }

    await user.save();
    res.json({ message: 'Subject removed successfully', subjects: user.subjects, activeSubject: user.subject, user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove subject', details: err.message });
  }
});

module.exports = router;
