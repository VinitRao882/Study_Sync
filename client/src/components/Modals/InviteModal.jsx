import React, { useState } from 'react';
import { useStore } from '../../store/useStore';

export default function InviteModal() {
  const { isInviteModalOpen, closeInviteModal, inviteCandidate, sendInvite } = useStore();

  const [selectedSlot, setSelectedSlot] = useState('Tuesday 6:00 PM');
  const [note, setNote] = useState('Hey! Saw our study goals and library habits match. Let\'s drill problem sets!');

  if (!isInviteModalOpen || !inviteCandidate) return null;

  const handleSend = () => {
    sendInvite(inviteCandidate.id, selectedSlot, note);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel p-6 max-w-lg w-full rounded-2xl border border-white/20 shadow-2xl relative">
        <button
          onClick={closeInviteModal}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition"
        >
          <i className="fa-solid fa-xmark text-lg"></i>
        </button>

        <div className="flex items-center gap-3 mb-4">
          <img
            src={inviteCandidate.avatar}
            alt={inviteCandidate.name}
            className="w-12 h-12 rounded-full border-2 border-cyan-400 object-cover"
          />
          <div>
            <h3 className="font-bold text-lg text-white">{inviteCandidate.name}</h3>
            <p className="text-xs text-cyan-400">
              <i className="fa-solid fa-medal mr-1"></i> {inviteCandidate.tier} Tier ({inviteCandidate.score})
            </p>
          </div>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">Target Subject</label>
            <input
              type="text"
              readOnly
              value={inviteCandidate.subject}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              Propose Session Slot (From Mutual Overlap)
            </label>
            <select
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="Tuesday 6:00 PM">Tuesday, 6:00 PM – 7:30 PM (Golden Hour Overlap)</option>
              <option value="Thursday 7:00 PM">Thursday, 7:00 PM – 8:30 PM (Golden Hour Overlap)</option>
              <option value="Saturday 2:00 PM">Saturday, 2:00 PM – 4:00 PM (Weekend Focus)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Personalized Invite Note</label>
            <textarea
              rows="3"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500"
            ></textarea>
          </div>

          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-3 text-[11px] text-blue-300 flex items-center gap-2">
            <i className="fa-solid fa-circle-info text-sm"></i>
            <span>Once accepted, a collaboration room is initialized with shared checklist & Pomodoro timer.</span>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSend}
            className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl transition text-xs shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-paper-plane"></i> Send Study Invite
          </button>
          <button
            onClick={closeInviteModal}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-slate-300 rounded-xl transition text-xs font-semibold"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
