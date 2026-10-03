import React from 'react';
import { useStore } from '../store/useStore';

export default function UpcomingSessionCard() {
  const { activeSession, setActiveTab, checkinSession, openCancelModal, user } = useStore();

  const partner = activeSession?.participants?.find(
    (p) => p._id !== user?._id && p !== user?._id
  );

  const partnerName = partner?.name || 'Sarah Jenkins';
  const partnerScore = partner?.reliability?.score || 96;

  const isCheckedIn = activeSession?.checkins?.some(
    (c) => c.user === user?._id || c.user?._id === user?._id
  );

  return (
    <div className="glass-panel p-6 flex flex-col justify-between border-blue-500/30 bg-gradient-to-b from-blue-950/20 to-slate-900/60">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs uppercase font-bold tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span> Up Next Today
          </span>
          <span className="text-xs text-slate-400 font-mono">Starts in 12 mins</span>
        </div>
        <h3 className="font-bold text-lg text-white mb-1">
          {activeSession?.title || 'Binary Trees & Recursion Drill'}
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Partner: <strong className="text-cyan-300">{partnerName}</strong> ({partnerScore} pts)
        </p>

        <div className="bg-slate-800/60 border border-white/10 rounded-xl p-3 flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400 text-lg">
            <i className="fa-solid fa-clock"></i>
          </div>
          <div className="text-xs">
            <p className="text-slate-300 font-bold">6:00 PM – 7:30 PM (90 Mins)</p>
            <p className={isCheckedIn ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
              <i className={`fa-solid ${isCheckedIn ? 'fa-check-circle' : 'fa-hourglass-start'} mr-1`}></i>
              {isCheckedIn ? 'You are Checked In (+5 pts awarded)' : 'Check-in window is OPEN'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {!isCheckedIn ? (
          <button
            onClick={checkinSession}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-badge-check"></i> Check-in Now (+5 Pts)
          </button>
        ) : (
          <div className="w-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold py-2 rounded-xl text-center text-xs">
            <i className="fa-solid fa-check mr-1.5"></i> Check-in Confirmed
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('collab')}
            className="flex-1 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 font-semibold py-2 rounded-xl transition text-xs flex items-center justify-center gap-1.5"
          >
            <i className="fa-solid fa-door-open"></i> Join Room
          </button>
          <button
            onClick={openCancelModal}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 px-3 py-2 rounded-xl transition text-xs font-semibold"
            title="Cancel this session"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
