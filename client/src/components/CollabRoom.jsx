import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { getSocket, joinSessionRoom, leaveSessionRoom } from '../services/socket';
import { sessionAPI } from '../services/api';
import { getVectorAvatar } from '../utils/avatar';

export default function CollabRoom() {
  const {
    activeSession,
    toggleTask,
    addTask,
    user,
    addToast,
    setActiveTab,
    voteEndSession,
    cancelVoteEnd,
    matches,
    invitePeerToSession,
    exitSession
  } = useStore();

  const roomId = activeSession?._id;
  const participants = activeSession?.participants || [];
  const otherParticipants = participants.filter(
    (p) => (p._id || p).toString() !== user?._id?.toString()
  );

  // Fallback single partner for display
  const primaryPartner = otherParticipants[0] || null;
  const partnerName = primaryPartner?.name || (activeSession ? 'Study Buddies' : 'Study Buddy');

  // Multi-user vote tracking
  const endVotes = activeSession?.endVotes || [];
  const totalParticipants = Math.max(1, participants.length);
  const votesCount = endVotes.length;
  const hasVoted = endVotes.some((v) => (v._id || v).toString() === user?._id?.toString());
  const isCompleted = activeSession?.status === 'completed';

  // Modal for adding more peers
  const [isAddBuddyOpen, setIsAddBuddyOpen] = useState(false);

  // Socket Connection Status
  const [isConnected, setIsConnected] = useState(false);

  // Pomodoro Timer State
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [timerMode, setTimerMode] = useState('focus'); // 'focus' | 'shortBreak' | 'longBreak'

  // Chat State
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [newTaskInput, setNewTaskInput] = useState('');


  const timerIntervalRef = useRef(null);
  const messagesEndRef = useRef(null);

  // 1. Fresh chat window: Reset messages & load history strictly for this active session
  useEffect(() => {
    if (!roomId) {
      setMessages([]);
      return;
    }

    const welcomeMsg = {
      id: 'fresh-welcome-' + Date.now(),
      senderId: 'system',
      senderName: 'StudySync Bot',
      message: activeSession
        ? `Fresh collaboration session started for ${activeSession.subject || 'study session'}. Welcome to the study room!`
        : 'Welcome to the Collaboration Room! Use the chat below to communicate in real time.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Immediately start with a clean fresh slate
    setMessages([welcomeMsg]);

    let isMounted = true;
    sessionAPI
      .getChatMessages(roomId)
      .then((res) => {
        if (!isMounted) return;
        if (res.data && Array.isArray(res.data) && res.data.length > 0) {
          const loaded = res.data.map((m) => ({
            id: m._id || Math.random().toString(),
            senderId: m.senderId || m.sender?._id || m.sender || 'user',
            senderName: m.senderName || 'Student',
            message: m.message,
            timestamp: m.timestamp
              ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Earlier'
          }));
          setMessages([welcomeMsg, ...loaded]);
        }
      })
      .catch((err) => {
        console.warn('[Chat] History fetch error:', err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [roomId, activeSession?.subject]);

  // 2. Connect Socket.io and handle live room events
  useEffect(() => {
    if (!roomId) return;

    const socket = getSocket();
    setIsConnected(socket.connected);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    joinSessionRoom(roomId);

    // Synchronized Timer Events
    socket.on('timer_started', ({ secondsLeft, mode }) => {
      setTimerSeconds(secondsLeft);
      if (mode) setTimerMode(mode);
      setIsRunning(true);
    });

    socket.on('timer_paused', ({ secondsLeft }) => {
      setTimerSeconds(secondsLeft);
      setIsRunning(false);
    });

    socket.on('timer_reset', ({ mode, secondsLeft }) => {
      setTimerMode(mode);
      setTimerSeconds(secondsLeft);
      setIsRunning(false);
    });

    socket.on('timer_ticked', ({ secondsLeft }) => {
      setTimerSeconds(secondsLeft);
    });

    // Synchronized Task Events
    socket.on('task_toggled', ({ taskId, completed, completedBy }) => {
      useStore.setState((state) => {
        if (!state.activeSession) return state;
        const updatedTasks = state.activeSession.tasks.map((t) =>
          t._id === taskId ? { ...t, completed, completedBy } : t
        );
        return {
          activeSession: { ...state.activeSession, tasks: updatedTasks }
        };
      });
      addToast('Checklist Updated', 'Partner checked off a study task.', 'info');
    });

    socket.on('task_added', ({ task }) => {
      useStore.setState((state) => {
        if (!state.activeSession) return state;
        return {
          activeSession: {
            ...state.activeSession,
            tasks: [...state.activeSession.tasks, task]
          }
        };
      });
      addToast('Task Added', `Partner added: "${task.title}"`, 'info');
    });

    // Synchronized Chat Events
    socket.on('receive_chat', (chatPayload) => {
      setMessages((prev) => {
        const isDuplicate = prev.some(
          (p) =>
            p.senderId === chatPayload.senderId &&
            p.message === chatPayload.message &&
            p.timestamp === chatPayload.timestamp
        );
        if (isDuplicate) return prev;
        return [...prev, chatPayload];
      });
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('timer_started');
      socket.off('timer_paused');
      socket.off('timer_reset');
      socket.off('timer_ticked');
      socket.off('task_toggled');
      socket.off('task_added');
      socket.off('receive_chat');
      leaveSessionRoom(roomId);
    };
  }, [roomId, addToast]);

  // Handle exiting completed study session
  const handleExitSession = () => {
    exitSession();
    addToast('Session Concluded', 'You have exited the study session. Returning to Buddies Dashboard.', 'info');
  };

  // Pomodoro Countdown Loop
  useEffect(() => {
    if (isRunning && !isCompleted) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setIsRunning(false);
            addToast('Block Completed!', 'Great job! Time for a short break.', 'success');
            return 0;
          }
          const next = prev - 1;
          if (next % 5 === 0 && roomId) {
            getSocket().emit('timer_tick', { sessionId: roomId, secondsLeft: next });
          }
          return next;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [isRunning, isCompleted, roomId, addToast]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Timer Controls
  const toggleTimer = () => {
    if (isCompleted) return;
    const socket = getSocket();
    if (isRunning) {
      setIsRunning(false);
      if (roomId) socket.emit('timer_pause', { sessionId: roomId, secondsLeft: timerSeconds });
    } else {
      setIsRunning(true);
      if (roomId) socket.emit('timer_start', { sessionId: roomId, secondsLeft: timerSeconds, mode: timerMode });
    }
  };

  const resetTimer = () => {
    if (isCompleted) return;
    const defaultSecs = timerMode === 'focus' ? 25 * 60 : timerMode === 'shortBreak' ? 5 * 60 : 15 * 60;
    setIsRunning(false);
    setTimerSeconds(defaultSecs);
    if (roomId) getSocket().emit('timer_reset', { sessionId: roomId, mode: timerMode, secondsLeft: defaultSecs });
  };

  const switchMode = (mode) => {
    if (isCompleted) return;
    const defaultSecs = mode === 'focus' ? 25 * 60 : mode === 'shortBreak' ? 5 * 60 : 15 * 60;
    setTimerMode(mode);
    setIsRunning(false);
    setTimerSeconds(defaultSecs);
    if (roomId) getSocket().emit('timer_reset', { sessionId: roomId, mode, secondsLeft: defaultSecs });
  };

  // SEND CHAT MESSAGE
  const sendMessage = (textToSend) => {
    if (isCompleted) return;
    if (!textToSend || !textToSend.trim() || !roomId) return;
    const text = textToSend.trim();
    const timeFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const senderName = user?.name || 'You';
    const senderId = user?._id || 'guest-' + Math.random().toString(36).substring(7);

    const payload = {
      id: Date.now().toString(),
      sessionId: roomId,
      message: text,
      senderName,
      senderId,
      timestamp: timeFormatted
    };

    // 1. Optimistic Instant Update: message appears immediately on screen
    setMessages((prev) => [...prev, payload]);
    setChatInput('');

    // 2. Broadcast to other participants via Socket.io
    try {
      getSocket().emit('send_chat', payload);
    } catch (err) {
      console.warn('[Chat] Socket broadcast note:', err);
    }

    // 3. Persist to MongoDB backend
    sessionAPI.sendChatMessage(roomId, text, senderName, senderId).catch((err) => {
      console.warn('[Chat] DB save note:', err.message);
    });

    // 4. Interactive Feedback: If solo or testing, StudySync Bot responds
    if (otherParticipants.length === 0) {
      setTimeout(() => {
        const botReplies = [
          "Got it! Let's stay locked in on this problem set.",
          "Awesome progress! Let's keep going until the Pomodoro timer dings.",
          "Noted! Remember to check off your checklist tasks to earn +2 reliability points.",
          "I'm keeping track of your focus block. Keep up the great work!"
        ];
        const randomReply = botReplies[Math.floor(Math.random() * botReplies.length)];
        const replyPayload = {
          id: (Date.now() + 1).toString(),
          senderId: 'bot-auto',
          senderName: 'Study Buddy Bot',
          message: randomReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, replyPayload]);
      }, 1000);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    sendMessage(chatInput);
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (isCompleted || !newTaskInput.trim()) return;
    addTask(newTaskInput.trim());
    setNewTaskInput('');
  };

  // If no active session, show clean empty state
  if (!activeSession) {
    return (
      <div className="surface-card bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto my-12 shadow-sm animate-in fade-in duration-200">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center text-2xl mx-auto mb-4 shadow-2xs">
          <i className="fa-solid fa-users-rectangle"></i>
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">No Active Study Session</h2>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-6">
          The collaboration study room is currently closed. Connect with a study buddy or accept an invitation to begin a synchronized collaborative study sprint.
        </p>
        <button
          onClick={() => setActiveTab('dashboard')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-sm inline-flex items-center gap-2"
        >
          <i className="fa-solid fa-user-group"></i>
          <span>Find Study Buddies</span>
        </button>
      </div>
    );
  }

  // Checklist tasks
  const tasks = activeSession?.tasks || [
    { _id: '1', title: 'Review lecture notes & core definitions', completed: false },
    { _id: '2', title: 'Solve 3 practice problems without hints', completed: false },
    { _id: '3', title: 'Summarize key takeaways & edge cases', completed: false }
  ];

  const totalTasks = tasks.length;
  const checkedTasks = tasks.filter((t) => t.completed).length;
  const progressPct = totalTasks > 0 ? Math.round((checkedTasks / totalTasks) * 100) : 0;

  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  // Candidates who can be invited into this session (not already in participants)
  const invitableCandidates = matches.filter(
    (m) => !participants.some((p) => (p._id || p).toString() === (m.id || m._id).toString())
  );

  return (
    <div className="relative h-full flex flex-col justify-start">
      {/* 1. UNANIMOUS VOTE CONCLUSION BANNER */}
      {isCompleted && (
        <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 text-center mb-3 shadow-md animate-in fade-in duration-200">
          <div className="inline-flex items-center gap-2 text-emerald-800 font-bold text-sm mb-1">
            <i className="fa-solid fa-flag-checkered text-emerald-600 text-base"></i>
            <span>Study Session Concluded by Unanimous Vote!</span>
          </div>
          <p className="text-xs text-slate-600 mb-3">
            +10 Reliability bonus points awarded to all members. Workspace and live chat are concluded.
          </p>
          <button
            type="button"
            onClick={handleExitSession}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition shadow-sm inline-flex items-center gap-2"
          >
            <i className="fa-solid fa-arrow-right-from-bracket"></i>
            <span>Exit to Buddies Dashboard</span>
          </button>
        </div>
      )}

      {/* 2. MAIN STUDY ROOM WORKSPACE (VISUALLY DIMMED & DISABLED WHEN COMPLETED) */}
      <div
        className={`flex flex-col gap-3 animate-in fade-in duration-150 h-full relative transition-all duration-300 ${
          isCompleted ? 'opacity-30 filter grayscale pointer-events-none select-none blur-[0.5px]' : ''
        }`}
      >
        {/* Top Header Card (Compact multi-user toolbar) */}
        <div className="surface-card p-3 px-4 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Avatar stack for all participants */}
            <div className="flex items-center -space-x-2">
              {participants.length > 0 ? (
                participants.map((p, idx) => (
                  <img
                    key={(p._id || p) + '-' + idx}
                    src={getVectorAvatar(p.name, p.avatar)}
                    alt={p.name || 'Member'}
                    title={p.name || 'Study Buddy'}
                    className="w-9 h-9 rounded-full border-2 border-white shadow-sm object-cover bg-white"
                  />
                ))
              ) : (
                <img
                  src={getVectorAvatar(user?.name, user?.avatar)}
                  alt="Me"
                  className="w-9 h-9 rounded-full border-2 border-white shadow-sm object-cover bg-white"
                />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  {activeSession?.title || 'Study Collaboration Room'}
                </h2>
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                  {participants.length > 1 ? `Group Session (${participants.length})` : 'Solo Sprint'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Course: <strong className="text-indigo-700">{activeSession?.subject || 'General Focus'}</strong> • Slot:{' '}
                <span className="text-slate-700 font-medium">{activeSession?.slot || 'Current Sprint'}</span>
              </p>
            </div>
          </div>

          {/* Action Controls: Add Buddy, Vote to End, Exit */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Add Multiple Users Button */}
            {activeSession && !isCompleted && (
              <button
                type="button"
                onClick={() => setIsAddBuddyOpen(true)}
                className="text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5"
                title="Invite another peer to join this active collaboration room"
              >
                <i className="fa-solid fa-user-plus text-[11px]"></i>
                <span>+ Add Buddy</span>
              </button>
            )}

            {/* Unanimous Vote to End Session */}
            {activeSession && !isCompleted && (
              <button
                type="button"
                onClick={hasVoted ? cancelVoteEnd : voteEndSession}
                className={`text-xs px-3 py-1.5 rounded-xl font-bold transition flex items-center gap-1.5 border shadow-2xs ${
                  hasVoted
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                }`}
                title="Session completes when 100% of study buddies vote to conclude (+10 points awarded)"
              >
                <i
                  className={`fa-solid ${
                    hasVoted ? 'fa-circle-check text-emerald-600' : 'fa-flag-checkered text-indigo-600'
                  } text-[11px]`}
                ></i>
                <span>
                  {hasVoted ? `Voted (${votesCount}/${totalParticipants}) • Cancel` : `Vote to End (${votesCount}/${totalParticipants})`}
                </span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('dashboard')}
              className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 px-3.5 py-1.5 rounded-xl font-semibold transition flex items-center gap-1.5"
            >
              <i className="fa-solid fa-arrow-left text-[11px]"></i>
              <span>Buddies</span>
            </button>
          </div>
        </div>

        {/* Main 2-Column Split: Left = Timer & Tasks, Right = Live Chat */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0 lg:h-[calc(100vh-145px)]">
          {/* Left Column: Focus Dial & Checklist (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0 h-full">
            {/* Pomodoro Timer (Compact) */}
            <div className="surface-card p-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col justify-between flex-shrink-0">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-stopwatch text-indigo-600 text-sm"></i>
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Focus Timer</h3>
                </div>
                {/* Mode Selector Tabs */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    disabled={isCompleted}
                    onClick={() => switchMode('focus')}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition ${
                      timerMode === 'focus' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sprint (25m)
                  </button>
                  <button
                    disabled={isCompleted}
                    onClick={() => switchMode('shortBreak')}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition ${
                      timerMode === 'shortBreak' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Short (5m)
                  </button>
                  <button
                    disabled={isCompleted}
                    onClick={() => switchMode('longBreak')}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md transition ${
                      timerMode === 'longBreak' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Long (15m)
                  </button>
                </div>
              </div>

              {/* Timer Display & Controls in single row */}
              <div className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-slate-900">
                    {timeFormatted}
                  </div>
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${
                      isRunning ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {timerMode === 'focus' ? 'Sprint' : 'Break'} • {isRunning ? 'Running' : 'Paused'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isCompleted}
                    onClick={toggleTimer}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm text-white ${
                      isRunning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-indigo-600 hover:bg-indigo-700'
                    }`}
                  >
                    <i className={`fa-solid ${isRunning ? 'fa-pause' : 'fa-play'} text-[10px]`}></i>
                    <span>{isRunning ? 'Pause' : 'Start'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCompleted}
                    onClick={resetTimer}
                    className="p-1.5 px-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold transition"
                    title="Reset Timer"
                  >
                    <i className="fa-solid fa-rotate-left text-[11px]"></i>
                  </button>
                </div>
              </div>
            </div>

            {/* Shared Checklist (Fills remaining height) */}
            <div className="surface-card p-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex items-center justify-between mb-1.5 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-list-check text-indigo-600 text-xs"></i>
                  <h3 className="text-xs font-bold text-slate-900">Shared Study Checklist</h3>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  +2 Pts / Task
                </span>
              </div>

              {/* Progress bar */}
              <div className="mb-2 bg-slate-50 p-2 rounded-xl border border-slate-200 flex-shrink-0">
                <div className="flex justify-between text-[11px] text-slate-700 mb-1 font-semibold">
                  <span>Checklist Progress</span>
                  <span>
                    {checkedTasks} of {totalTasks} ({progressPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  ></div>
                </div>
              </div>

              {/* Task list with internal scrolling */}
              <div className="space-y-1.5 flex-1 min-h-0 overflow-y-auto pr-1">
                {tasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center gap-2.5 p-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 transition"
                  >
                    <input
                      type="checkbox"
                      disabled={isCompleted}
                      checked={task.completed}
                      onChange={() => toggleTask(task._id)}
                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-400 cursor-pointer flex-shrink-0"
                    />
                    <span
                      className={`flex-1 text-xs ${
                        task.completed ? 'line-through text-slate-400 font-medium' : 'text-slate-900 font-semibold'
                      }`}
                    >
                      {task.title}
                    </span>
                    {task.completed && (
                      <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded flex-shrink-0">
                        +2 Pts
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Task Input (Pinned at bottom of checklist) */}
              <form onSubmit={handleAddTask} className="flex gap-2 mt-2 pt-2 border-t border-slate-200 flex-shrink-0">
                <input
                  type="text"
                  disabled={isCompleted}
                  value={newTaskInput}
                  onChange={(e) => setNewTaskInput(e.target.value)}
                  placeholder="Add task to checklist..."
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
                <button
                  type="submit"
                  disabled={isCompleted}
                  className="bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition flex items-center gap-1 shadow-sm flex-shrink-0"
                >
                  <i className="fa-solid fa-plus text-[10px]"></i> Add
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Live Chat Box (7 cols) - Fills height, complete chat always on screen */}
          <div className="lg:col-span-7 flex flex-col h-full min-h-0 surface-card bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            {/* Chat Header with Real-Time Status */}
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs">
                  <i className="fa-solid fa-comments"></i>
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                    {participants.length > 1
                      ? `Live Group Chat (${participants.length} Active)`
                      : 'Study Room Chat'}
                  </h3>
                  <p className="text-[11px] text-slate-500">Real-time room synchronization</p>
                </div>
              </div>

              {/* Socket Status Pill */}
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                    isConnected
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isConnected ? 'bg-emerald-600 animate-pulse' : 'bg-amber-500'
                    }`}
                  ></span>
                  <span>{isConnected ? 'Socket Live' : 'Connecting...'}</span>
                </span>
              </div>
            </div>

            {/* Chat Message Stream (Internal scroll, full vertical space) */}
            <div className="p-3.5 flex-1 min-h-0 overflow-y-auto space-y-2.5 bg-slate-50/50">
              {messages.map((m) => {
                const isMe =
                  m.senderId === user?._id ||
                  m.senderName === 'You' ||
                  (user?.name && m.senderName === user.name);
                const isSystem = m.senderId === 'system' || m.senderId === 'bot-auto';

                if (isSystem) {
                  return (
                    <div key={m.id} className="text-center my-1.5">
                      <div className="inline-block bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs px-3 py-1.5 rounded-xl shadow-2xs max-w-sm">
                        <span className="font-bold mr-1">🤖 {m.senderName}:</span>
                        <span>{m.message}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1.5 mb-1 text-[10px] text-slate-500">
                      {!isMe && (
                        <img
                          src={getVectorAvatar(m.senderName)}
                          alt={m.senderName}
                          className="w-4 h-4 rounded-full border border-slate-300 bg-white inline-block"
                        />
                      )}
                      <span className="font-bold text-slate-700">{isMe ? 'You' : m.senderName}</span>
                      <span>•</span>
                      <span>{m.timestamp}</span>
                    </div>
                    <div
                      className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isMe
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-white border border-slate-300 text-slate-900 rounded-tl-none'
                      }`}
                    >
                      {m.message}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Chips & Chat Input Box (Pinned permanently at bottom of screen) */}
            <div className="p-2.5 sm:p-3 border-t border-slate-200 bg-white space-y-2 flex-shrink-0">
              {/* Quick message suggestions */}
              <div className="flex flex-wrap gap-1.5">
                {['👋 Ready to start!', '⏱️ Timer running', '✅ Task completed', '☕ 5-min break?'].map(
                  (chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isCompleted}
                      onClick={() => sendMessage(chip)}
                      className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium transition disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  )
                )}
              </div>

              {/* Chat Form */}
              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  disabled={isCompleted}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={isCompleted ? "Session concluded - Chat is closed" : "Type a message... (Press Enter to send)"}
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white transition disabled:bg-slate-100 disabled:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={isCompleted}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <i className="fa-solid fa-paper-plane text-xs"></i>
                  <span>Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Invite Additional Peers to Session */}
      {isAddBuddyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 p-5 max-w-md w-full rounded-2xl shadow-xl relative">
            <button
              onClick={() => setIsAddBuddyOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <i className="fa-solid fa-xmark text-base"></i>
            </button>

            <h3 className="font-bold text-sm text-slate-900 mb-1 flex items-center gap-2">
              <i className="fa-solid fa-user-plus text-indigo-600"></i>
              <span>Invite Peers to Collaboration Room</span>
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Bring another study buddy into this active room to synchronize timers and chat together.
            </p>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {invitableCandidates.length > 0 ? (
                invitableCandidates.map((candidate) => (
                  <div
                    key={candidate.id || candidate._id}
                    className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={getVectorAvatar(candidate.name, candidate.avatar)}
                        alt={candidate.name}
                        className="w-8 h-8 rounded-full border border-slate-200 bg-white object-cover"
                      />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 leading-tight">
                          {candidate.name}
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          {candidate.subject} • {candidate.score} pts
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        invitePeerToSession(
                          candidate.id || candidate._id,
                          activeSession?.slot,
                          `Join our active group sprint for ${activeSession?.subject || 'study session'}!`
                        );
                        setIsAddBuddyOpen(false);
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1 rounded-lg text-xs transition shadow-2xs"
                    >
                      Invite
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-xs text-slate-500">
                  No other buddies available to invite right now.
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsAddBuddyOpen(false)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-1.5 rounded-xl text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
