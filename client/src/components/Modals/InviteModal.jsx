import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { getVectorAvatar } from '../../utils/avatar';

export default function InviteModal() {
  const { isInviteModalOpen, closeInviteModal, inviteCandidate, sendInvite } = useStore();

  const [selectedSlot, setSelectedSlot] = useState('Tuesday 6:00 PM');
  const [note, setNote] = useState('Hey! Saw our study goals and library habits match. Let\'s drill problem sets!');

  if (!isInviteModalOpen || !inviteCandidate) return null;

  const handleSend = () => {
    const candidateId = inviteCandidate.id || inviteCandidate._id;
    sendInvite(candidateId, selectedSlot, note);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 p-6 max-w-lg w-full rounded-2xl shadow-xl relative">
        <button
          onClick={closeInviteModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition"
        >
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>

        <div className="flex items-center gap-3 mb-4">
          <img
            src={getVectorAvatar(inviteCandidate.name, inviteCandidate.avatar)}
            alt={inviteCandidate.name}
            className="w-12 h-12 rounded-full border border-slate-200 object-cover bg-white"
          />
          <div>
            <h3 className="font-bold text-base text-slate-900">{inviteCandidate.name}</h3>
            <p className="text-xs text-indigo-600 font-medium">
              <i className="fa-solid fa-medal mr-1"></i> {inviteCandidate.tier} Tier ({inviteCandidate.score} pts)
            </p>
          </div>
        </div>

        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block text-slate-700 font-medium mb-1">Target Subject</label>
            <input
              type="text"
              readOnly
              value={inviteCandidate.subject}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 font-medium"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">
              Proposed Session Slot
            </label>
            <select
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-indigo-500 font-medium"
            >
              <option value="Tuesday 6:00 PM">Tuesday, 6:00 PM – 7:30 PM (Evening Focus)</option>
              <option value="Thursday 7:00 PM">Thursday, 7:00 PM – 8:30 PM (Evening Focus)</option>
              <option value="Saturday 2:00 PM">Saturday, 2:00 PM – 4:00 PM (Weekend Sprint)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Personal Note</label>
            <textarea
              rows="3"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-3 text-[11px] text-indigo-700 flex items-center gap-2">
            <i className="fa-solid fa-circle-info text-xs"></i>
            <span>Sending an invite starts a collaborative room with a shared checklist and Pomodoro timer.</span>
          </div>
        </div>

        <div className="flex gap-2.5 mt-5">
          <button
            onClick={handleSend}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition text-xs shadow-sm flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-paper-plane"></i> Send Invite & Enter Room
          </button>
          <button
            onClick={closeInviteModal}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition text-xs font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
