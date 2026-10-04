import React from 'react';
import { useStore } from '../store/useStore';

export default function UpcomingSessionCard() {
  const { activeSession, setActiveTab, checkinSession, openCancelModal, user } = useStore();

  const partner = activeSession?.participants?.find(
    (p) => (p._id && p._id !== user?._id) || (p !== user?._id && typeof p === 'object' && p._id)
  );

  const isCheckedIn = activeSession?.checkins?.some(
    (c) => c.user === user?._id || c.user?._id === user?._id
  );

  if (!activeSession) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-sm">
              <i className="fa-regular fa-calendar"></i>
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">Active Session</h2>
              <p className="text-[11px] text-slate-500">Live Study Room Status</p>
            </div>
          </div>

          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2 text-lg">
              <i className="fa-solid fa-hourglass-start"></i>
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">No Active Session</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Select a peer below and send an invite, or enter the Study Room directly to start a solo focus block.
            </p>
          </div>
        </div>

        <button
          onClick={() => setActiveTab('collab')}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 rounded-xl transition text-xs shadow-sm flex items-center justify-center gap-2"
        >
          <i className="fa-solid fa-door-open"></i> Enter Study Room
        </button>
      </div>
    );
  }

  const partnerName = partner?.name || 'Study Partner';
  const partnerScore = partner?.reliability?.score || 70;

  return (
    <div className="bg-white border border-indigo-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-full ring-1 ring-indigo-50">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] uppercase font-bold tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></span> Live Session
          </span>
          <span className="text-xs text-slate-400 font-mono">In Progress</span>
        </div>

        <h3 className="font-bold text-base text-slate-900 mb-1">
          {activeSession?.title || 'Study Sprint'}
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          Partner: <strong className="text-slate-800">{partnerName}</strong> ({partnerScore} pts)
        </p>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 text-base">
            <i className="fa-solid fa-clock"></i>
          </div>
          <div className="text-xs">
            <p className="text-slate-800 font-semibold">{activeSession?.slot || 'Current Study Block'}</p>
            <p className={isCheckedIn ? 'text-emerald-600 font-medium' : 'text-amber-600 font-medium'}>
              <i className={`fa-solid ${isCheckedIn ? 'fa-circle-check' : 'fa-hourglass-start'} mr-1`}></i>
              {isCheckedIn ? 'Checked In (+5 pts awarded)' : 'Check-in window is open'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2 mt-2">
        {!isCheckedIn ? (
          <button
            onClick={checkinSession}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 text-xs"
          >
            <i className="fa-solid fa-check"></i> Check-in Now (+5 Pts)
          </button>
        ) : (
          <div className="w-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold py-2 rounded-xl text-center text-xs">
            <i className="fa-solid fa-check mr-1.5"></i> Check-in Confirmed
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('collab')}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-xl transition text-xs flex items-center justify-center gap-1.5"
          >
            <i className="fa-solid fa-door-open"></i> Open Room
          </button>
          <button
            onClick={openCancelModal}
            className="bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 px-3 py-2 rounded-xl transition text-xs font-medium"
            title="Cancel session"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
