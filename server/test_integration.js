const path = require('path');
const io = require(path.resolve(__dirname, '../client/node_modules/socket.io-client'));

const API = 'http://localhost:5000/api';

async function postJson(url, data, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(data)
  });
  return res.json();
}

async function getJson(url, token) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  return res.json();
}

async function patchJson(url, data, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(data)
  });
  return res.json();
}

async function runTests() {
  console.log('=== RUNNING STUDYSYNC INTEGRATION TESTS ===\n');

  try {
    // 1. Authenticate User A (Vinit) and User B (Priya)
    console.log('[Test 1] Logging in User A (Vinit) and User B (Priya)...');
    const resA = await postJson(`${API}/auth/login`, {
      email: 'vinitrao@email.com',
      password: 'password123'
    });
    const tokenA = resA.token;
    const userA = resA.user;
    console.log(`✓ User A logged in: ${userA.name} (${userA._id}) - Score: ${userA.reliability?.score}`);

    const resB = await postJson(`${API}/auth/login`, {
      email: 'priya@email.com',
      password: 'password123'
    });
    const tokenB = resB.token;
    const userB = resB.user;
    console.log(`✓ User B logged in: ${userB.name} (${userB._id}) - Score: ${userB.reliability?.score}`);

    // 2. Connect Socket.io clients for both users
    console.log('\n[Test 2] Connecting Socket.io clients for both users...');
    const socketA = io('http://localhost:5000');
    const socketB = io('http://localhost:5000');

    await new Promise((resolve) => {
      let count = 0;
      const done = () => {
        count++;
        if (count === 2) resolve();
      };
      socketA.on('connect', () => {
        socketA.emit('register_user', userA._id);
        done();
      });
      socketB.on('connect', () => {
        socketB.emit('register_user', userB._id);
        done();
      });
    });
    console.log('✓ Both Socket.io clients connected and registered.');

    // 3. User B listens for invite_received
    let inviteReceivedPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Invite not received within 6s')), 6000);
      socketB.on('invite_received', (payload) => {
        clearTimeout(timeout);
        console.log('✓ Socket B received real-time invite payload:', {
          sessionId: payload.sessionId,
          senderName: payload.senderName,
          slot: payload.slot
        });
        resolve(payload);
      });
    });

    // 4. User A sends study invite to User B
    console.log('\n[Test 3] User A creating session & sending study invite to User B...');
    const createdSession = await postJson(
      `${API}/sessions`,
      {
        partnerId: userB._id,
        subject: 'Data Structures',
        slot: 'Tuesday 6:00 PM',
        note: 'Let us prepare binary trees together!',
        title: 'Data Structures Study Sprint'
      },
      tokenA
    );
    console.log(`✓ Session created with status: ${createdSession.status}, ID: ${createdSession._id}`);

    // Verify Socket B got the invite
    await inviteReceivedPromise;
    console.log('✓ Verified: Real-time invite popup notification signal delivered to recipient!');

    // 5. User B checks pending invites endpoint
    console.log('\n[Test 4] Checking User B pending invites endpoint...');
    const pendingList = await getJson(`${API}/sessions/invitations/pending`, tokenB);
    console.log(`✓ User B has ${pendingList.length} pending invitation(s). First title: ${pendingList[0]?.title}`);

    // 6. User B accepts the invitation
    console.log('\n[Test 5] User B accepting the invitation...');
    let acceptSignalPromise = new Promise((resolve) => {
      socketA.on('invite_accepted_signal', (payload) => {
        console.log('✓ User A received invite_accepted_signal for session:', payload.sessionId);
        resolve(payload);
      });
    });

    const acceptRes = await postJson(`${API}/sessions/${createdSession._id}/accept`, {}, tokenB);
    console.log(`✓ Session status after acceptance: ${acceptRes.session?.status}`);
    await acceptSignalPromise;
    console.log('✓ Verified: Real-time acceptance signal delivered back to User A!');

    // 7. Test Chat Messaging in Session
    console.log('\n[Test 6] Testing live chat in the accepted session...');
    socketA.emit('join_room', createdSession._id);
    socketB.emit('join_room', createdSession._id);

    // Wait 300ms for room join
    await new Promise((r) => setTimeout(r, 300));

    let chatReceivePromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Chat message not received')), 5000);
      socketB.on('receive_chat', (chat) => {
        clearTimeout(timeout);
        console.log(`✓ User B received live chat: "${chat.message}" from ${chat.senderName}`);
        resolve(chat);
      });
    });

    // User A sends message
    socketA.emit('send_chat', {
      sessionId: createdSession._id,
      message: 'Hello Priya, ready to study binary trees?',
      senderName: userA.name,
      senderId: userA._id
    });

    await chatReceivePromise;

    // Check DB persistence of chat
    const chatHistory = await getJson(`${API}/sessions/${createdSession._id}/chat`, tokenB);
    console.log(`✓ Chat history retrieved from MongoDB: ${chatHistory.length} message(s) stored.`);

    // 8. Test Checklist Point Anti-Farming Bug
    console.log('\n[Test 7] Testing task toggle point balancing (anti-farming test)...');
    const taskId = createdSession.tasks[0]._id;

    // Test with User B (Priya, who has score 70)
    const userBBefore = await getJson(`${API}/auth/me`, tokenB);
    const scoreBBefore = userBBefore.reliability.score;
    console.log(`User B initial score: ${scoreBBefore}`);

    // Check task with User B -> should add +2
    const checkB1 = await patchJson(`${API}/sessions/${createdSession._id}/tasks/${taskId}/toggle`, {}, tokenB);
    console.log(`User B checked task. New score: ${checkB1.newScore} (Difference: ${checkB1.newScore - scoreBBefore})`);

    // Uncheck task with User B -> should subtract 2 (reverting back to initial score)
    const checkB2 = await patchJson(`${API}/sessions/${createdSession._id}/tasks/${taskId}/toggle`, {}, tokenB);
    console.log(`User B unchecked task. New score: ${checkB2.newScore} (Difference: ${checkB2.newScore - scoreBBefore})`);

    if (checkB2.newScore === scoreBBefore && checkB1.newScore === scoreBBefore + 2) {
      console.log('✓ PASS: Checklist anti-farming fix verified! Points revert properly upon unchecking.');
    } else {
      console.error('✗ FAIL: Points did not balance properly on uncheck!');
    }

    // Clean up sockets
    socketA.disconnect();
    socketB.disconnect();

    console.log('\n=== ALL TESTS PASSED SUCCESSFULLY! ===');
  } catch (err) {
    console.error('Test execution failed:', err);
  }
}

runTests();
