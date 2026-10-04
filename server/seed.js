const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Reliability = require('./models/Reliability');
const Session = require('./models/Session');

const configuredURI = process.env.MONGODB_URI;
const localURI = 'mongodb://127.0.0.1:27017/studysync';

function generateSlots(activeIndices = []) {
  const grid = new Array(91).fill(false);
  activeIndices.forEach(idx => {
    if (idx >= 0 && idx < 91) grid[idx] = true;
  });
  return grid;
}

const seedData = async () => {
  try {
    let connected = false;

    // Try configured / Atlas URI if valid
    if (configuredURI && !configuredURI.includes('xxxxx')) {
      try {
        console.log('[Seed] Connecting to configured MongoDB URI...');
        await mongoose.connect(configuredURI, { serverSelectionTimeoutMS: 5000 });
        console.log('[Seed] Connected to Cloud / Configured MongoDB Atlas database!');
        connected = true;
      } catch (err) {
        console.warn(`[Seed] Could not connect to configured URI (${err.message}). Trying local MongoDB...`);
      }
    }

    // Fallback to local MongoDB
    if (!connected) {
      await mongoose.connect(localURI, { serverSelectionTimeoutMS: 5000 });
      console.log('[Seed] Connected successfully to local MongoDB at mongodb://127.0.0.1:27017/studysync');
    }

    console.log('[Seed] Clearing existing collections and seeding data...');

    await User.deleteMany({});
    await Reliability.deleteMany({});
    await Session.deleteMany({});

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    // 1. Alex Johnson (Main Active User - Gold Tier 88)
    const alexUser = new User({
      name: 'Alex Johnson',
      email: 'alex.j@university.edu',
      password: passwordHash,
      major: 'Computer Science',
      university: 'Tech University',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      subject: 'Data Structures',
      goal: 'Aggressive Exam Prep',
      environment: 'Quiet Library',
      pacing: 'Pomodoro (25/5)',
      availabilityGrid: generateSlots([10, 11, 17, 18, 24, 25, 31, 32, 45, 46, 52, 53, 59, 60])
    });
    await alexUser.save();

    const alexRel = new Reliability({
      user: alexUser._id,
      score: 88,
      ledger: [
        { action: 'Session Check-in on time', delta: 5, timestamp: new Date(Date.now() - 24 * 3600 * 1000) },
        { action: 'Completed Syllabus Task: AVL Trees', delta: 2, timestamp: new Date(Date.now() - 48 * 3600 * 1000) },
        { action: 'Session Check-in on time', delta: 5, timestamp: new Date(Date.now() - 96 * 3600 * 1000) },
        { action: 'Late Session Cancellation (<2h)', delta: -5, timestamp: new Date(Date.now() - 7 * 24 * 3600 * 1000) },
        { action: 'Initial Baseline Verification', delta: 70, timestamp: new Date(Date.now() - 30 * 24 * 3600 * 1000) }
      ]
    });
    await alexRel.save();
    alexUser.reliability = alexRel._id;
    await alexUser.save();

    // 2. Sarah Jenkins (Diamond Tier 96)
    const sarahUser = new User({
      name: 'Sarah Jenkins',
      email: 'sarah.j@university.edu',
      password: passwordHash,
      major: 'Data Science & AI',
      university: 'Stanford Univ',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
      subject: 'Data Structures',
      goal: 'Aggressive Exam Prep',
      environment: 'Quiet Library',
      pacing: 'Pomodoro (25/5)',
      availabilityGrid: generateSlots([10, 11, 17, 18, 24, 25, 31, 32, 38, 39, 45, 46])
    });
    await sarahUser.save();

    const sarahRel = new Reliability({
      user: sarahUser._id,
      score: 96,
      ledger: [
        { action: 'Session Check-in on time', delta: 5, timestamp: new Date() },
        { action: 'Completed Syllabus Task', delta: 2, timestamp: new Date() },
        { action: 'Consistent Check-in Streak', delta: 10, timestamp: new Date() },
        { action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }
      ]
    });
    await sarahRel.save();
    sarahUser.reliability = sarahRel._id;
    await sarahUser.save();

    // 3. David Chen (Gold Tier 86)
    const davidUser = new User({
      name: 'David Chen',
      email: 'david.c@university.edu',
      password: passwordHash,
      major: 'Computer Systems',
      university: 'UC Berkeley',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      subject: 'Data Structures',
      goal: 'Aggressive Exam Prep',
      environment: 'Quiet Library',
      pacing: 'Marathon (90m+)',
      availabilityGrid: generateSlots([10, 17, 24, 31, 45, 52])
    });
    await davidUser.save();

    const davidRel = new Reliability({
      user: davidUser._id,
      score: 86,
      ledger: [
        { action: 'Session Check-in on time', delta: 5, timestamp: new Date() },
        { action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }
      ]
    });
    await davidRel.save();
    davidUser.reliability = davidRel._id;
    await davidUser.save();

    // 4. Maya Patel (Gold Tier 91)
    const mayaUser = new User({
      name: 'Maya Patel',
      email: 'maya.p@university.edu',
      password: passwordHash,
      major: 'Computer Science',
      university: 'Carnegie Mellon',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
      subject: 'Machine Learning',
      goal: 'Aggressive Exam Prep',
      environment: 'Quiet Library',
      pacing: 'Pomodoro (25/5)',
      availabilityGrid: generateSlots([11, 18, 25, 32, 46])
    });
    await mayaUser.save();

    const mayaRel = new Reliability({
      user: mayaUser._id,
      score: 91,
      ledger: [{ action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }]
    });
    await mayaRel.save();
    mayaUser.reliability = mayaRel._id;
    await mayaUser.save();

    // 5. Elena Rostova (Silver Tier 70)
    const elenaUser = new User({
      name: 'Elena Rostova',
      email: 'elena.r@university.edu',
      password: passwordHash,
      major: 'Applied Mathematics',
      university: 'MIT',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      subject: 'Calculus III',
      goal: 'Deep Conceptual Understanding',
      environment: 'Quiet Library',
      pacing: 'Marathon (90m+)',
      availabilityGrid: generateSlots([8, 9, 15, 16, 22, 23, 29, 30])
    });
    await elenaUser.save();

    const elenaRel = new Reliability({
      user: elenaUser._id,
      score: 70,
      ledger: [{ action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }]
    });
    await elenaRel.save();
    elenaUser.reliability = elenaRel._id;
    await elenaUser.save();

    // 6. Jordan Smith (Bronze Tier 52 - Quarantined)
    const jordanUser = new User({
      name: 'Jordan Smith',
      email: 'jordan.s@university.edu',
      password: passwordHash,
      major: 'Software Engineering',
      university: 'State College',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      subject: 'Data Structures',
      goal: 'Casual Homework Help',
      environment: 'Buzzing Cafe',
      pacing: 'Marathon (90m+)',
      availabilityGrid: generateSlots([10, 11, 17, 18])
    });
    await jordanUser.save();

    const jordanRel = new Reliability({
      user: jordanUser._id,
      score: 52,
      ledger: [
        { action: 'Ghosted Session (No-show)', delta: -15, timestamp: new Date() },
        { action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }
      ]
    });
    await jordanRel.save();
    jordanUser.reliability = jordanRel._id;
    await jordanUser.save();

    // 7. Tyler Miller (Bronze Tier 45 - Quarantined)
    const tylerUser = new User({
      name: 'Tyler Miller',
      email: 'tyler.m@university.edu',
      password: passwordHash,
      major: 'Biology',
      university: 'Pre-Med College',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
      subject: 'Organic Chemistry',
      goal: 'Casual Homework Help',
      environment: 'Buzzing Cafe',
      pacing: 'Marathon (90m+)',
      availabilityGrid: generateSlots([12, 13, 19, 20])
    });
    await tylerUser.save();

    const tylerRel = new Reliability({
      user: tylerUser._id,
      score: 45,
      ledger: [
        { action: 'Ghosted Session (No-show)', delta: -15, timestamp: new Date() },
        { action: 'Late Cancellation (<2h)', delta: -5, timestamp: new Date() },
        { action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }
      ]
    });
    await tylerRel.save();
    tylerUser.reliability = tylerRel._id;
    await tylerUser.save();

    // 8. Sample Active Session between Alex and Sarah
    const activeSession = new Session({
      title: 'CS 301 Study Sprint: Binary Trees & Recursion',
      subject: 'Data Structures',
      participants: [alexUser._id, sarahUser._id],
      startTime: new Date(Date.now() + 12 * 60 * 1000), // In 12 mins
      endTime: new Date(Date.now() + (12 + 90) * 60 * 1000),
      durationMinutes: 90,
      status: 'active',
      checkins: [
        { user: alexUser._id, checkedInAt: new Date(Date.now() - 2 * 60 * 1000) },
        { user: sarahUser._id, checkedInAt: new Date(Date.now() - 1 * 60 * 1000) }
      ],
      tasks: [
        { title: 'Review AVL Tree Height Balancing Theorems', completed: true, completedBy: alexUser._id, isCustom: false },
        { title: 'Implement Single & Double Rotations (C++)', completed: true, completedBy: sarahUser._id, isCustom: false },
        { title: 'LeetCode #110: Balanced Binary Tree', completed: true, completedBy: alexUser._id, isCustom: false },
        { title: 'LeetCode #104: Maximum Depth of Binary Tree', completed: false, isCustom: false },
        { title: 'Final Quiz Prep: Red-Black vs AVL Properties', completed: false, isCustom: false }
      ],
      chatMessages: [
        {
          sender: sarahUser._id,
          senderName: 'Sarah Jenkins',
          message: 'Checked in! I just opened the LeetCode binary tree problem set.',
          timestamp: new Date(Date.now() - 60 * 1000)
        },
        {
          sender: alexUser._id,
          senderName: 'Alex Johnson',
          message: "Awesome, let's start the 25-minute Pomodoro sprint!",
          timestamp: new Date()
        }
      ]
    });
    await activeSession.save();

    console.log('[Seed] Database successfully seeded with Personas, Buddies, Reliability Ledgers, and active Collab Session!');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
    process.exit(1);
  }
};

seedData();
