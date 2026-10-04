import React from 'react';
import { useStore } from '../../store/useStore';
import { getVectorAvatar } from '../../utils/avatar';

export default function SessionEndedModal() {
  const { activeSession, exitSession, openLedgerModal, addToast } = useStore();

  const isCompleted = activeSession?.status === 'completed';

  if (!isCompleted) return null;

  const participants = activeSession?.participants || [];
  const totalParticipants = Math.max(1, participants.length);
  const endVotes = activeSession?.endVotes || [];
  const votesCount = endVotes.length;

  const handleExit = () => {
    exitSession();
    addToast('Session Concluded', 'You have exited the study session. Returning to Buddies Dashboard.', 'info');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border-2 border-emerald-500 rounded-3xl p-6 sm:p-8 max-w-lg w-full text-center shadow-2xl relative animate-in zoom-in-95 duration-200">
        {/* Celebratory Icon */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mx-auto mb-4 border border-emerald-200 shadow-sm">
          <i className="fa-solid fa-flag-checkered"></i>
        </div>

        {/* Unanimous Vote Badge */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-3 border border-emerald-200 shadow-2xs">
          <i className="fa-solid fa-circle-check text-emerald-600"></i>
          <span>Unanimous Vote Reached ({votesCount}/{totalParticipants} Voted Yes)</span>
        </div>

        {/* Title */}
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
          Study Session Concluded!
        </h2>

        {/* Explanation */}
        <p className="text-xs sm:text-sm text-slate-600 mb-5 leading-relaxed max-w-md mx-auto">
          All study partners agreed to finish the session. <strong className="text-emerald-700 font-bold">+10 Reliability bonus points</strong> have been awarded to every participant! Access to this study room and live chat is now concluded.
        </p>

        {/* Participants Award Summary Card */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6 text-left">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2.5">
            Participants Awarded (+10 pts each):
          </span>
          <div className="space-y-2">
            {participants.map((p, idx) => (
              <div
                key={(p._id || p) + '-' + idx}
                className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-2 px-3 shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src={getVectorAvatar(p.name, p.avatar)}
                    alt={p.name || 'Student'}
                    className="w-7 h-7 rounded-full border border-slate-200 bg-white object-cover"
                  />
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 leading-tight">
                      {p.name || 'Study Buddy'}
                    </h4>
                    <p className="text-[10px] text-slate-500">{p.subject || activeSession?.subject || 'Course'}</p>
                  </div>
                </div>
                <span className="text-xs font-bold font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                  +10 pts
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons (Card STAYS until student clicks Exit) */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleExit}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm transition shadow-md flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-arrow-right-from-bracket"></i>
            <span>Exit to Buddies Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => {
              openLedgerModal();
            }}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-semibold py-3 px-4 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
          >
            <i className="fa-solid fa-chart-line text-indigo-600"></i>
            <span>View Ledger</span>
          </button>
        </div>
      </div>
    </div>
  );
}
