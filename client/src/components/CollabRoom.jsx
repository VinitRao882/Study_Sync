import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { getSocket, joinSessionRoom, leaveSessionRoom } from '../services/socket';
import Heatmap from './Heatmap';

export default function CollabRoom() {
  const { activeSession, toggleTask, addTask, user, addToast } = useStore();

  const sessionId = activeSession?._id || 'mock-session-1';
  const partner = activeSession?.participants?.find(
    (p) => p._id !== user?._id && p !== user?._id
  );
  const partnerName = partner?.name || 'Sarah Jenkins';

  // Pomodoro Timer State
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [timerMode, setTimerMode] = useState('focus'); // 'focus' | 'shortBreak' | 'longBreak'

  // Chat State
  const [messages, setMessages] = useState([
    {
      senderId: 'partner-id',
      senderName: partnerName,
      message: 'Checked in! I just opened the LeetCode binary tree problem set.',
      timestamp: '5:59 PM'
    },
    {
      senderId: user?._id || 'user-id',
      senderName: user?.name || 'Alex (You)',
      message: "Awesome, let's start the 25-minute Pomodoro sprint!",
      timestamp: '6:00 PM'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [newTaskInput, setNewTaskInput] = useState('');

  const timerIntervalRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Connect Socket.io and listen for room events
  useEffect(() => {
    const socket = getSocket();
    joinSessionRoom(sessionId);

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
      addToast('Checklist Updated', 'Study partner updated a task.', 'info');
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
      setMessages((prev) => [...prev, chatPayload]);
    });

    return () => {
      socket.off('timer_started');
      socket.off('timer_paused');
      socket.off('timer_reset');
      socket.off('timer_ticked');
      socket.off('task_toggled');
      socket.off('task_added');
      socket.off('receive_chat');
      leaveSessionRoom(sessionId);
    };
  }, [sessionId, addToast]);

  // Pomodoro Countdown Loop
  useEffect(() => {
    if (isRunning) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setIsRunning(false);
            addToast('Sprint Complete!', 'Great work! Take a short break.', 'success');
            return 0;
          }
          const next = prev - 1;
          // Periodically emit tick
          if (next % 5 === 0) {
            getSocket().emit('timer_tick', { sessionId, secondsLeft: next });
          }
          return next;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [isRunning, sessionId, addToast]);

  // Scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Timer Controls
  const toggleTimer = () => {
    const socket = getSocket();
    if (isRunning) {
      setIsRunning(false);
      socket.emit('timer_pause', { sessionId, secondsLeft: timerSeconds });
    } else {
      setIsRunning(true);
      socket.emit('timer_start', { sessionId, secondsLeft: timerSeconds, mode: timerMode });
    }
  };

  const resetTimer = () => {
    const defaultSecs = timerMode === 'focus' ? 25 * 60 : timerMode === 'shortBreak' ? 5 * 60 : 15 * 60;
    setIsRunning(false);
    setTimerSeconds(defaultSecs);
    getSocket().emit('timer_reset', { sessionId, mode: timerMode, secondsLeft: defaultSecs });
  };

  const switchMode = (mode) => {
    const defaultSecs = mode === 'focus' ? 25 * 60 : mode === 'shortBreak' ? 5 * 60 : 15 * 60;
    setTimerMode(mode);
    setIsRunning(false);
    setTimerSeconds(defaultSecs);
    getSocket().emit('timer_reset', { sessionId, mode, secondsLeft: defaultSecs });
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const payload = {
      sessionId,
      message: chatInput.trim(),
      senderName: user?.name || 'Alex (You)',
      senderId: user?._id || 'user-id',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    getSocket().emit('send_chat', payload);
    setChatInput('');
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    addTask(newTaskInput.trim());
    setNewTaskInput('');
  };

  // Checklist calculations
  const tasks = activeSession?.tasks || [
    { _id: '1', title: 'Review AVL Tree Height Balancing Theorems', completed: true },
    { _id: '2', title: 'Implement Single & Double Rotations (C++)', completed: true },
    { _id: '3', title: 'LeetCode #110: Balanced Binary Tree', completed: true },
    { _id: '4', title: 'LeetCode #104: Maximum Depth of Binary Tree', completed: false },
    { _id: '5', title: 'Final Quiz Prep: Red-Black vs AVL Properties', completed: false }
  ];

  const totalTasks = tasks.length;
  const checkedTasks = tasks.filter((t) => t.completed).length;
  const progressPct = totalTasks > 0 ? Math.round((checkedTasks / totalTasks) * 100) : 0;

  const minutes = Math.floor(timerSeconds / 60);
  const seconds = timerSeconds % 60;
  const timeFormatted = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Session Room Header Banner */}
      <div className="glass-panel p-6 border-b border-white/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl shadow-lg shadow-cyan-500/30">
              <i className="fa-solid fa-people-group"></i>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-white">
                  {activeSession?.title || 'CS 301 Study Sprint'}
                </h2>
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span> Live Session
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Collaborative Room with <strong className="text-cyan-300">{partnerName}</strong> (Diamond Tier • Score 96)
              </p>
            </div>
          </div>

          {/* Dual Check-in Verification Banner */}
          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-xl px-4 py-2.5 flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span className="text-slate-300">
                You: <strong className="text-emerald-400">Checked In</strong>
              </span>
            </div>
            <span className="text-slate-600">|</span>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span className="text-slate-300">
                {partnerName}: <strong className="text-emerald-400">Checked In</strong>
              </span>
            </div>
            <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded ml-2">
              +5 Reliability Awarded
            </span>
          </div>
        </div>
      </div>

      {/* Collaboration Room Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. Pomodoro Focus Dial (4 cols) */}
        <div className="glass-panel p-6 lg:col-span-4 flex flex-col items-center justify-between text-center relative">
          <div className="w-full text-left mb-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <i className="fa-solid fa-stopwatch text-red-400"></i> Sync Focus Room
            </h3>
            <p className="text-xs text-slate-400">Shared timer synchronizes paired students in real-time.</p>
          </div>

          {/* Timer Dial */}
          <div className={`timer-dial my-4 ${timerMode !== 'focus' ? 'break-mode' : ''}`}>
            <span className="font-mono text-4xl font-extrabold tracking-wider text-white">
              {timeFormatted}
            </span>
            <span
              className={`text-[10px] uppercase font-bold tracking-widest mt-1 ${
                timerMode === 'focus' ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {timerMode === 'focus' ? 'Focus Block' : timerMode === 'shortBreak' ? 'Short Break' : 'Long Break'}
            </span>
          </div>

          {/* Controls */}
          <div className="w-full space-y-3">
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => switchMode('focus')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  timerMode === 'focus'
                    ? 'bg-red-500/20 text-red-300 border-red-500/30'
                    : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
                }`}
              >
                25m Focus
              </button>
              <button
                type="button"
                onClick={() => switchMode('shortBreak')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  timerMode === 'shortBreak'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
                }`}
              >
                5m Break
              </button>
              <button
                type="button"
                onClick={() => switchMode('longBreak')}
                className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                  timerMode === 'longBreak'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-white/5 text-slate-400 border-white/5 hover:bg-white/10'
                }`}
              >
                15m Break
              </button>
            </div>

            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={toggleTimer}
                className={`flex-1 font-bold py-2.5 rounded-xl shadow-lg transition text-sm flex items-center justify-center gap-2 ${
                  isRunning
                    ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/30'
                    : 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/30'
                }`}
              >
                <i className={`fa-solid ${isRunning ? 'fa-pause' : 'fa-play'}`}></i>
                {isRunning ? 'Pause Sprint' : 'Start Sprint'}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="bg-white/10 hover:bg-white/20 text-slate-300 font-semibold px-4 py-2.5 rounded-xl transition text-sm"
              >
                <i className="fa-solid fa-rotate-left"></i>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/5 w-full flex items-center justify-between text-[11px] text-slate-400">
            <span>Sprint: <strong className="text-slate-200">Round 2 / 4</strong></span>
            <span className="text-emerald-400"><i className="fa-solid fa-shield mr-1"></i> Accountability Guard ON</span>
          </div>
        </div>

        {/* 2. Shared Task Checklist (5 cols) */}
        <div className="glass-panel p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <i className="fa-solid fa-list-check text-blue-400"></i> Auto-Generated Checklist
              </h3>
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded font-mono">
                Syllabus Parsed
              </span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Checking off a task before/during session awards <strong className="text-blue-400">+2 Reliability Points</strong>.
            </p>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs text-slate-300 mb-1 font-semibold">
                <span>Session Completion</span>
                <span>{checkedTasks} of {totalTasks} Done ({progressPct}%)</span>
              </div>
              <div className="vector-progress-bar">
                <div
                  className="vector-progress-fill vector-fill-goal"
                  style={{ width: `${progressPct}%` }}
                ></div>
              </div>
            </div>

            {/* Task Items */}
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {tasks.map((task) => (
                <div
                  key={task._id}
                  className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition"
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task._id)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-slate-800 border-slate-600 cursor-pointer"
                  />
                  <span
                    className={`flex-1 text-xs ${
                      task.completed ? 'line-through text-slate-400' : 'text-slate-200'
                    }`}
                  >
                    {task.title}
                  </span>
                  {task.completed ? (
                    <span className="text-[10px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      +2 Pts
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 font-mono">Pending</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add Task Input */}
          <form onSubmit={handleAddTask} className="flex gap-2 mt-4 pt-3 border-t border-white/5">
            <input
              type="text"
              value={newTaskInput}
              onChange={(e) => setNewTaskInput(e.target.value)}
              placeholder="Add study task to checklist..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-xl text-xs font-bold text-white transition flex items-center gap-1.5"
            >
              <i className="fa-solid fa-plus"></i> Add
            </button>
          </form>
        </div>

        {/* 3. Heatmap & Chat (3 cols) */}
        <div className="space-y-6 lg:col-span-3">
          <Heatmap />

          {/* Live In-Room Chat */}
          <div className="glass-panel p-5 flex flex-col h-[340px] justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-white/5">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <i className="fa-solid fa-comments text-cyan-400"></i> Session Chat
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">Socket.io Connected</span>
              </div>

              {/* Message stream */}
              <div className="space-y-3 mt-3 overflow-y-auto max-h-[200px] pr-1 text-xs">
                {messages.map((m, idx) => {
                  const isMe = m.senderId === user?._id || m.senderName?.includes('You');
                  return (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl border ${
                        isMe
                          ? 'bg-blue-600/10 border-blue-500/20 text-right'
                          : 'bg-white/5 border-white/5'
                      }`}
                    >
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                        <span className={`font-bold ${isMe ? 'text-blue-300' : 'text-cyan-300'}`}>
                          {m.senderName}
                        </span>
                        <span>{m.timestamp}</span>
                      </div>
                      <p className="text-slate-200">{m.message}</p>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="flex gap-2 mt-3 pt-2 border-t border-white/5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type message..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="bg-cyan-600 hover:bg-cyan-500 px-3 py-1.5 rounded-xl text-xs font-bold text-white transition"
              >
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
