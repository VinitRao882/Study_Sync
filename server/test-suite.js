const mongoose = require('mongoose');
const { app, server } = require('./server');
const User = require('./models/User');
const Reliability = require('./models/Reliability');
const Session = require('./models/Session');

async function runTestSuite() {
  console.log('\n=============================================');
  console.log('   RUNNING STUDY SYNC INTEGRATION TESTS');
  console.log('=============================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Verify Database Connection
    assert(mongoose.connection.readyState === 1, 'MongoDB is connected and ready');

    // 2. Test User Registration
    const testEmail = `test.student.${Date.now()}@university.edu`;
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);

    const testUser = new User({
      name: 'Test Student',
      email: testEmail,
      password: hash,
      major: 'Computer Science',
      subject: 'Data Structures',
      goal: 'Aggressive Exam Prep',
      environment: 'Quiet Library',
      pacing: 'Pomodoro (25/5)',
      availabilityGrid: new Array(91).fill(false)
    });
    await testUser.save();

    const testRel = new Reliability({
      user: testUser._id,
      score: 70,
      ledger: [{ action: 'Initial Baseline Verification', delta: 70, timestamp: new Date() }]
    });
    await testRel.save();
    testUser.reliability = testRel._id;
    await testUser.save();

    assert(testUser._id && testUser.email === testEmail, 'User registered successfully in MongoDB');
    assert(testRel.score === 70 && testRel.tier === 'Silver', 'User reliability initialized at 70 (Silver Tier)');

    // 3. Test Multi-Factor Matching Algorithm
    const { calculateCompatibility } = require('./utils/matchingAlgorithm');
    const sarahUser = await User.findOne({ email: 'sarah.j@university.edu' }).populate('reliability');

    if (sarahUser) {
      const matchResult = calculateCompatibility(testUser, sarahUser);
      assert(matchResult.totalMatch >= 0 && matchResult.totalMatch <= 100, `Compatibility computed: ${matchResult.totalMatch}% Match`);
      assert(matchResult.goalPts === 40, 'Goal Alignment awarded 40 pts for matching Aggressive Exam Prep');
      assert(matchResult.stylePts === 20, 'Study Style awarded 20 pts for matching Quiet Library + Pomodoro');
      console.log(`      ↳ Schedule: ${matchResult.scheduleOverlapPts}/40 pts, Goal: ${matchResult.goalPts}/40 pts, Style: ${matchResult.stylePts}/20 pts`);
    }

    // 4. Test Anti-Ghosting Quarantine Filter
    const tylerUser = await User.findOne({ email: 'tyler.m@university.edu' }).populate('reliability');
    if (tylerUser) {
      const matchWithTyler = calculateCompatibility(testUser, tylerUser);
      assert(matchWithTyler.isQuarantined === true, 'Tyler (score 45) correctly quarantined against Test Student (score 70)');
      assert(matchWithTyler.minAcceptedThreshold === 60, 'Minimum accepted score threshold calculated as 60 (70 - 10)');
    }

    // 5. Test Collaboration Room & Session Persistence
    let session = await Session.findOne({ status: 'active' });
    if (!session) {
      session = new Session({
        title: 'CS 301 Study Sprint',
        subject: 'Data Structures',
        participants: [testUser._id],
        startTime: new Date(),
        tasks: [{ title: 'Implement AVL Tree Balance', completed: false }]
      });
      await session.save();
    }
    assert(session._id != null, `Session active: "${session.title}"`);

    // 6. Test Task Completion & +2 Reliability Points Award
    const initialScore = testRel.score;
    await testRel.addTransaction('Completed Task: "Implement AVL Tree Balance"', 2, session._id);
    const updatedRel = await Reliability.findById(testRel._id);
    assert(updatedRel.score === initialScore + 2, `Checklist completion awarded +2 points (Score: ${initialScore} -> ${updatedRel.score})`);

    // 7. Test Chat Message Persistence
    const chatMsg = {
      sender: testUser._id,
      senderName: testUser.name,
      message: 'Hello partner, let us drill AVL trees!',
      timestamp: new Date()
    };
    session.chatMessages.push(chatMsg);
    await session.save();

    const reloadedSession = await Session.findById(session._id);
    const savedMsg = reloadedSession.chatMessages.find(m => m.message === 'Hello partner, let us drill AVL trees!');
    assert(savedMsg != null, 'Chat message saved and retrieved from MongoDB Session');

    // Cleanup test user
    await User.findByIdAndDelete(testUser._id);
    await Reliability.findByIdAndDelete(testRel._id);

    console.log('\n---------------------------------------------');
    console.log(`Tests Finished: ${passed} Passed, ${failed} Failed`);
    console.log('---------------------------------------------\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test Suite encountered error:', err);
    process.exit(1);
  }
}

// Give server 1 second to connect, then run tests
setTimeout(runTestSuite, 1000);
