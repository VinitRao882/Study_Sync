import React, { useState } from 'react';
import { useStore } from '../store/useStore';

const BLOCKS = [
  { id: 0, label: 'Morning', time: '8am - 12pm' },
  { id: 1, label: 'Afternoon', time: '12pm - 5pm' },
  { id: 2, label: 'Evening', time: '5pm - 9pm' },
  { id: 3, label: 'Night', time: '9pm - 12am' }
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function PersonaQuiz() {
  const { user, updatePersona, setActiveTab } = useStore();

  const [subject, setSubject] = useState(user?.subject || 'Data Structures');
  const [goal, setGoal] = useState(user?.goal || 'Aggressive Exam Prep');
  const [environment, setEnvironment] = useState(user?.environment || 'Quiet Library');
  const [pacing, setPacing] = useState(user?.pacing || 'Pomodoro (25/5)');
  const [availabilityGrid, setAvailabilityGrid] = useState(
    user?.availabilityGrid?.length === 28
      ? [...user.availabilityGrid]
      : new Array(28).fill(false)
  );

  const toggleSlot = (idx) => {
    const updated = [...availabilityGrid];
    updated[idx] = !updated[idx];
    setAvailabilityGrid(updated);
  };

  const applyPreset = (preset) => {
    const newGrid = new Array(28).fill(false);
    if (preset === 'evenings') {
      // Evening & Night (blocks 2 & 3) on Weekdays (days 0 to 4)
      for (let b of [2, 3]) {
        for (let d = 0; d < 5; d++) {
          newGrid[b * 7 + d] = true;
        }
      }
    } else if (preset === 'weekends') {
      // All blocks on Weekends (days 5 & 6)
      for (let b = 0; b < 4; b++) {
        for (let d = 0; d < 5; d++) {
          // keep weekday empty
        }
        newGrid[b * 7 + 5] = true;
        newGrid[b * 7 + 6] = true;
      }
    } else if (preset === 'all') {
      newGrid.fill(true);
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
    <div className="space-y-4 animate-in fade-in duration-150">
      {/* Header Strip */}
      <div className="surface-card p-4 px-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-sm">
            <i className="fa-solid fa-sliders"></i>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 leading-tight">
              Study Persona & Habits Calibration
            </h2>
            <p className="text-xs text-slate-500">
              Calibrate your study habits. Our 40/40/20 algorithm matches you with peers sharing your pace and schedule.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 px-3.5 py-2 rounded-xl font-semibold transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-xl transition text-xs shadow-sm flex items-center gap-1.5"
          >
            <i className="fa-solid fa-check text-xs"></i>
            <span>Save Preferences</span>
          </button>
        </div>
      </div>

      {/* Top 3-Column Preferences Row (Zero Wasted Space) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. Target Subject */}
        <div className="surface-card p-4 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                1
              </span>
              <h3 className="font-bold text-xs text-slate-900">Target Academic Course</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Which course or subject are you actively preparing?
            </p>

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Data Structures, Machine Learning..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 focus:bg-white font-medium transition"
            />
          </div>

          {user?.subjects && user.subjects.length > 0 && (
            <div className="mt-3 pt-2 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-semibold block mb-1">Your Courses:</span>
              <div className="flex flex-wrap gap-1">
                {user.subjects.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubject(s)}
                    className={`text-[10px] px-2 py-0.5 rounded border transition font-medium ${
                      subject.toLowerCase() === s.toLowerCase()
                        ? 'bg-indigo-600 text-white border-indigo-700 font-semibold'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Primary Study Goal */}
        <div className="surface-card p-4 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold">
                2
              </span>
              <h3 className="font-bold text-xs text-slate-900">Study Goal (40% Weight)</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-2.5">
              Aligns study urgency with peers.
            </p>

            <div className="space-y-1.5">
              {[
                { val: 'Aggressive Exam Prep', icon: 'fa-fire text-rose-500' },
                { val: 'Continuous Coding Practice', icon: 'fa-laptop-code text-indigo-500' },
                { val: 'Deep Conceptual Understanding', icon: 'fa-lightbulb text-amber-500' },
                { val: 'Casual Homework Help', icon: 'fa-mug-hot text-teal-500' }
              ].map((opt) => (
                <label
                  key={opt.val}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-xs transition ${
                    goal === opt.val
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="quiz-goal"
                    value={opt.val}
                    checked={goal === opt.val}
                    onChange={(e) => setGoal(e.target.value)}
                    className="text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <i className={`fa-solid ${opt.icon} text-xs`}></i>
                  <span className="truncate">{opt.val}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Environment & Pacing */}
        <div className="surface-card p-4 bg-white flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold">
                3
              </span>
              <h3 className="font-bold text-xs text-slate-900">Environment & Pace (20% Weight)</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-3">
              Calibrate your preferred study style.
            </p>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Preferred Environment:
                </label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  <option value="Quiet Library">Quiet Library (Silent Focus)</option>
                  <option value="Virtual Voice Room">Virtual Voice Room (Live Voice)</option>
                  <option value="Coffee Shop / Group">Coffee Shop / Group (Ambient)</option>
                  <option value="Solo Sprinter">Solo Sprinter (Accountability only)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Pacing Style:
                </label>
                <select
                  value={pacing}
                  onChange={(e) => setPacing(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  <option value="Pomodoro (25/5)">Pomodoro (25m Focus / 5m Break)</option>
                  <option value="Extended Flow (50/10)">Extended Flow (50m Focus / 10m Break)</option>
                  <option value="Deep 90-Min Sprint">Deep 90-Min Sprint</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Full-Width Simplified 4x7 Weekly Availability Grid */}
      <div className="surface-card p-5 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                4
              </span>
              <h3 className="font-bold text-xs text-slate-900">
                Weekly Availability Grid (40% Weight)
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Click slots when you are free to study ({selectedCount} blocks selected). Overlapping blocks score highest in matches.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-400 font-bold mr-1">Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('evenings')}
              className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg font-semibold border border-slate-300 transition"
            >
              Weekday Evenings
            </button>
            <button
              type="button"
              onClick={() => applyPreset('weekends')}
              className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded-lg font-semibold border border-slate-300 transition"
            >
              Weekends
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="text-[11px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg font-semibold border border-indigo-200 transition"
            >
              All Slots
            </button>
            <button
              type="button"
              onClick={() => setAvailabilityGrid(new Array(28).fill(false))}
              className="text-[11px] text-slate-500 hover:text-rose-600 px-2 py-1 transition font-medium"
            >
              Clear
            </button>
          </div>
        </div>

        {/* 4x7 Interactive Grid (Full-Width Clean Table) */}
        <div className="overflow-x-auto">
          <div className="grid grid-cols-8 gap-2 min-w-[620px] text-center">
            {/* Header row */}
            <div className="text-[11px] font-bold text-slate-400 p-2 text-left">Time Block</div>
            {DAYS.map((d) => (
              <div key={d} className="text-xs font-bold text-slate-800 p-2 bg-slate-100 rounded-xl border border-slate-200">
                {d}
              </div>
            ))}

            {/* Block rows */}
            {BLOCKS.map((block, bIdx) => (
              <React.Fragment key={block.id}>
                <div className="p-2 text-left flex flex-col justify-center bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-xs font-bold text-slate-900 leading-tight">{block.label}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{block.time}</span>
                </div>
                {DAYS.map((day, dIdx) => {
                  const idx = bIdx * 7 + dIdx;
                  const isActive = availabilityGrid[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleSlot(idx)}
                      className={`h-11 rounded-xl border flex flex-col items-center justify-center transition-all ${
                        isActive
                          ? 'bg-indigo-600 border-indigo-700 text-white font-bold shadow-sm ring-2 ring-indigo-300'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600'
                      }`}
                      title={`${day} ${block.label} (${block.time})`}
                    >
                      <i className={`fa-solid ${isActive ? 'fa-check text-xs' : 'fa-plus text-[10px]'}`}></i>
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="w-3.5 h-3.5 bg-indigo-600 rounded"></span>
            <span>
              <strong>{selectedCount} of 28</strong> blocks scheduled ({Math.round((selectedCount / 28) * 100)}% coverage)
            </span>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-xl transition text-xs shadow-sm flex items-center justify-center gap-1.5"
          >
            <i className="fa-solid fa-floppy-disk"></i>
            <span>Save Schedule & Update Matches</span>
          </button>
        </div>
      </div>
    </div>
  );
}
