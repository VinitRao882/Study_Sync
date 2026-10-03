import React from 'react';
import { useStore } from '../store/useStore';

export default function ActivePersonaCard() {
  const { user, setActiveTab } = useStore();

  const subject = user?.subject || 'Data Structures';
  const goal = user?.goal || 'Aggressive Exam Prep';
  const environment = user?.environment || 'Quiet Library';
  const pacing = user?.pacing || 'Pomodoro (25/5)';
  const availableHours = user?.availabilityGrid ? user.availabilityGrid.filter(Boolean).length : 14;

  return (
    <div className="glass-panel p-6 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <i className="fa-solid fa-brain text-purple-400"></i> Active Study Persona
        </h2>
        <button
          onClick={() => setActiveTab('quiz')}
          className="text-xs bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 px-2.5 py-1 rounded-lg border border-purple-500/30 font-semibold transition"
        >
          <i className="fa-solid fa-pen-to-square mr-1"></i> Edit
        </button>
      </div>

      <div className="space-y-3">
        <div className="bg-white/5 p-3 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Target Subject</span>
            <p className="font-bold text-sm text-blue-400 flex items-center gap-2">
              <i className="fa-solid fa-code"></i> {subject}
            </p>
          </div>
          <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded font-mono">
            Major Req
          </span>
        </div>

        <div className="bg-white/5 p-3 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Primary Goal</span>
            <p className="font-bold text-sm text-red-400 flex items-center gap-2">
              <i className="fa-solid fa-fire"></i> {goal}
            </p>
          </div>
          <span className="text-xs bg-red-500/20 text-red-300 px-2 py-0.5 rounded font-bold">
            2 Wks Out
          </span>
        </div>

        <div className="bg-white/5 p-3 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[11px] text-slate-400 uppercase font-semibold">Habits & Environment</span>
            <p className="font-bold text-sm text-emerald-400 flex items-center gap-2">
              <i className="fa-solid fa-book-open"></i> {environment} + {pacing}
            </p>
          </div>
          <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
            Method
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-white/5">
        <span>
          Availability: <strong className="text-slate-200">{availableHours} hrs / wk</strong>
        </span>
        <span className="text-emerald-400">
          <i className="fa-solid fa-circle text-[8px] mr-1"></i> Ready for Pairing
        </span>
      </div>
    </div>
  );
}
