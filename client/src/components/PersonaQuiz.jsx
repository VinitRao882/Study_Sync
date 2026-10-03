import React, { useState } from 'react';
import { useStore } from '../store/useStore';

const TIMES = ['9 AM', '10 AM', '11 AM', '12 PM', '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM', '9 PM'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function PersonaQuiz() {
  const { user, updatePersona, setActiveTab } = useStore();

  const [subject, setSubject] = useState(user?.subject || 'Data Structures');
  const [goal, setGoal] = useState(user?.goal || 'Aggressive Exam Prep');
  const [environment, setEnvironment] = useState(user?.environment || 'Quiet Library');
  const [pacing, setPacing] = useState(user?.pacing || 'Pomodoro (25/5)');
  const [availabilityGrid, setAvailabilityGrid] = useState(
    user?.availabilityGrid?.length === 91
      ? [...user.availabilityGrid]
      : new Array(91).fill(false)
  );

  const toggleSlot = (idx) => {
    const updated = [...availabilityGrid];
    updated[idx] = !updated[idx];
    setAvailabilityGrid(updated);
  };

  const applyPreset = (preset) => {
    const newGrid = new Array(91).fill(false);
    if (preset === 'evenings') {
      // 6 PM to 10 PM on Weekdays (indices 9 to 12 in hours, days 0 to 4)
      for (let h = 9; h <= 12; h++) {
        for (let d = 0; d < 5; d++) {
          newGrid[h * 7 + d] = true;
        }
      }
    } else if (preset === 'weekends') {
      // 1 PM to 6 PM on Weekends (indices 4 to 8 in hours, days 5 and 6)
      for (let h = 4; h <= 8; h++) {
        for (let d = 5; d <= 6; d++) {
          newGrid[h * 7 + d] = true;
        }
      }
    }
    setAvailabilityGrid(newGrid);
  };

  const handleSave = () => {
    updatePersona({
      subject,
      goal,
      environment,
      pacing,
      availabilityGrid
    });
  };

  const selectedCount = availabilityGrid.filter(Boolean).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="glass-panel p-6 border-b border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display font-extrabold text-white flex items-center gap-3">
              <i className="fa-solid fa-sliders text-blue-400"></i> Study Persona Calibration Quiz
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Configure your preferences. The matching algorithm dynamically normalizes these vectors to generate partner compatibility scores.
            </p>
          </div>
          <button
            onClick={handleSave}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl transition shadow-lg shadow-blue-500/30 flex items-center gap-2 text-sm self-start sm:self-auto"
          >
            <i className="fa-solid fa-floppy-disk"></i> Save & Recalculate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Quiz Questions (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Question 1: Target Subject */}
          <div className="glass-panel p-5">
            <label className="block font-bold text-sm text-slate-200 mb-2 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold">
                1
              </span>
              Primary Academic Course / Focus
            </label>
            <p className="text-xs text-slate-400 mb-3">Which core topic do you need accountability for?</p>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="Data Structures">CS 301: Data Structures & Algorithms</option>
              <option value="Machine Learning">CS 460: Machine Learning & Neural Nets</option>
              <option value="Calculus III">MATH 240: Multivariable Calculus III</option>
              <option value="Organic Chemistry">CHEM 220: Organic Chemistry II</option>
              <option value="Physics">PHYS 211: General Physics Mechanics</option>
            </select>
          </div>

          {/* Question 2: Primary Goal (40% Weight) */}
          <div className="glass-panel p-5">
            <label className="block font-bold text-sm text-slate-200 mb-2 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">
                2
              </span>
              Academic Goal Alignment (40% Scoring Weight)
            </label>
            <p className="text-xs text-slate-400 mb-3">Strict Boolean check. Crammers will not be matched with casual learners.</p>
            <div className="space-y-2.5">
              {[
                {
                  val: 'Aggressive Exam Prep',
                  title: 'Aggressive Exam Prep',
                  desc: 'Intensive problem drill, past finals, 2 weeks out. Strict accountability.',
                  icon: 'fa-fire text-red-400'
                },
                {
                  val: 'Continuous Coding Practice',
                  title: 'Continuous Coding Practice',
                  desc: 'Consistent LeetCode drills, project work, methodical weekly cadence.',
                  icon: 'fa-laptop-code text-cyan-400'
                },
                {
                  val: 'Deep Conceptual Understanding',
                  title: 'Deep Conceptual Understanding',
                  desc: 'Theory-first, reading papers, proof breakdowns, thorough pacing.',
                  icon: 'fa-lightbulb text-purple-400'
                },
                {
                  val: 'Casual Homework Help',
                  title: 'Casual Homework Help',
                  desc: 'Weekly problem set review, relaxed question-and-answer exchange.',
                  icon: 'fa-mug-hot text-amber-400'
                }
              ].map((opt) => (
                <label
                  key={opt.val}
                  className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                    goal === opt.val
                      ? 'bg-blue-600/15 border-blue-500/50'
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <input
                    type="radio"
                    name="quiz-goal"
                    value={opt.val}
                    checked={goal === opt.val}
                    onChange={(e) => setGoal(e.target.value)}
                    className="mt-1 text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="font-bold text-sm text-white flex items-center gap-1.5">
                      <i className={`fa-solid ${opt.icon} text-xs`}></i> {opt.title}
                    </p>
                    <p className="text-xs text-slate-400">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Question 3: Habits & Environment (20% Weight) */}
          <div className="glass-panel p-5">
            <label className="block font-bold text-sm text-slate-200 mb-2 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold">
                3
              </span>
              Environment & Pacing Habits (20% Weight)
            </label>
            <div className="space-y-4 text-xs mt-3">
              <div>
                <span className="text-slate-400 block mb-1.5 font-semibold">Study Environment:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEnvironment('Quiet Library')}
                    className={`p-2.5 rounded-lg font-bold text-center border transition ${
                      environment === 'Quiet Library'
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <i className="fa-solid fa-volume-xmark mr-1"></i> Quiet Library
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnvironment('Buzzing Cafe')}
                    className={`p-2.5 rounded-lg font-semibold text-center border transition ${
                      environment === 'Buzzing Cafe'
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <i className="fa-solid fa-mug-saucer mr-1"></i> Buzzing Cafe
                  </button>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block mb-1.5 font-semibold">Pacing Method:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPacing('Pomodoro (25/5)')}
                    className={`p-2.5 rounded-lg font-bold text-center border transition ${
                      pacing.includes('Pomodoro')
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <i className="fa-solid fa-stopwatch mr-1"></i> Pomodoro (25/5)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPacing('Marathon (90m+)')}
                    className={`p-2.5 rounded-lg font-semibold text-center border transition ${
                      pacing.includes('Marathon')
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    <i className="fa-solid fa-person-running mr-1"></i> Marathon (90m+)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Interactive 7-Day Availability Grid (7 cols - 40% Weight) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold">
                    4
                  </span>
                  <h3 className="font-bold text-base text-white">Weekly Availability Grid (40% Weight)</h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Click across 1-hour time blocks. Overlap intersection powers the algorithm.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-lg border border-cyan-500/20">
                {selectedCount} Hours Selected
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="text-[11px] text-slate-400">Quick Presets:</span>
              <button
                type="button"
                onClick={() => applyPreset('evenings')}
                className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-md text-slate-300 transition"
              >
                🌙 Weekday Evenings (6-10 PM)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('weekends')}
                className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-md text-slate-300 transition"
              >
                ☀️ Weekends (1-6 PM)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('clear')}
                className="text-xs bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 px-2.5 py-1 rounded-md text-red-300 transition"
              >
                ✕ Clear All
              </button>
            </div>

            {/* Interactive Grid */}
            <div className="overflow-x-auto pb-2">
              <div className="min-w-[540px]">
                {/* Header row */}
                <div className="avail-grid mb-1">
                  <div className="avail-header-cell">Time</div>
                  {DAYS.map((d, di) => (
                    <div
                      key={d}
                      className={`avail-header-cell ${di >= 5 ? 'text-cyan-400 font-bold' : ''}`}
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Grid rows */}
                <div className="space-y-1">
                  {TIMES.map((time, hIdx) => (
                    <div key={time} className="avail-grid">
                      <div className="avail-time-cell font-mono">{time}</div>
                      {DAYS.map((_, dIdx) => {
                        const slotIdx = hIdx * 7 + dIdx;
                        const isActive = availabilityGrid[slotIdx];
                        return (
                          <div
                            key={slotIdx}
                            onClick={() => toggleSlot(slotIdx)}
                            className={`avail-slot ${isActive ? 'active' : ''}`}
                          ></div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 mt-4 pt-3 border-t border-white/5">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-blue-600 inline-block"></span> Available Slot
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-white/5 inline-block border border-white/10"></span> Busy
                </span>
              </div>
              <span className="text-slate-400">Intersection calculated against peers in real-time</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
