import React from 'react';
import { useStore } from '../../store/useStore';
import { getVectorAvatar } from '../../utils/avatar';

export default function InviteNotificationModal() {
  const { pendingInvite, acceptInvite, declineInvite } = useStore();

  if (!pendingInvite) return null;

  return (
    <div className="fixed top-6 right-6 z-50 max-w-md w-full animate-in slide-in-from-top-4 fade-in duration-200">
      <div className="surface-card bg-white border-2 border-indigo-500 shadow-2xl p-5 rounded-2xl relative ring-4 ring-indigo-500/10">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md">
              Study Invite Received!
            </span>
          </div>
          <button
            onClick={() => declineInvite(pendingInvite)}
            className="text-slate-400 hover:text-slate-600 transition"
            title="Dismiss"
          >
            <i className="fa-solid fa-xmark text-sm"></i>
          </button>
        </div>

        {/* Sender Info & Avatar */}
        <div className="flex items-center gap-3.5 mb-3 bg-slate-50 border border-slate-200 p-3 rounded-xl">
          <img
            src={getVectorAvatar(pendingInvite.senderName, pendingInvite.senderAvatar)}
            alt={pendingInvite.senderName}
            className="w-12 h-12 rounded-full border-2 border-indigo-300 object-cover bg-white"
          />
          <div className="overflow-hidden">
            <h4 className="font-bold text-sm text-slate-900 leading-tight">
              {pendingInvite.senderName}
            </h4>
            <p className="text-xs text-indigo-700 font-semibold mt-0.5">
              Course: {pendingInvite.subject || 'General Study'}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              Slot: {pendingInvite.slot || 'Immediate Session'}
            </p>
          </div>
        </div>

        {/* Note if provided */}
        {pendingInvite.note && (
          <p className="text-xs text-slate-600 bg-indigo-50/50 border border-indigo-100 p-2.5 rounded-lg mb-4 italic">
            "{pendingInvite.note}"
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => acceptInvite(pendingInvite)}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-sm flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-check"></i>
            <span>Accept & Enter Study Room</span>
          </button>
          <button
            type="button"
            onClick={() => declineInvite(pendingInvite)}
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-semibold px-4 py-2.5 rounded-xl text-xs transition"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
