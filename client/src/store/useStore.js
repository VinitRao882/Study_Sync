import { create } from 'zustand';
import { authAPI, matchAPI, sessionAPI, reliabilityAPI } from '../services/api';
import { getSocket } from '../services/socket';

export const useStore = create((set, get) => ({
  // Authentication & User State
  user: null,
  token: localStorage.getItem('studysync_token') || null,
  reliability: null,
  isLoadingUser: true,

  // Navigation / Views: 'dashboard' | 'quiz' | 'collab'
  activeTab: 'dashboard',

  // Matches State
  matches: [],
  availableSubjects: [],
  quarantinedCount: 0,
  quarantinedMatches: [],
  isLoadingMatches: false,
  quarantineFilterActive: true,
  selectedSubjectFilter: 'all',
  showQuarantinedList: false,

  // Collaboration Room / Session State
  activeSession: null,
  isLoadingSession: false,
  pendingInvite: null,

  // Modal States
  isAuthModalOpen: false,
  isLedgerModalOpen: false,
  isInviteModalOpen: false,
  isCancelModalOpen: false,
  inviteCandidate: null,

  // Toast Notifications
  toasts: [],

  // ================= ACTIONS =================

  setActiveTab: (tab) => set({ activeTab: tab }),

  openAuthModal: () => set({ isAuthModalOpen: true }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),

  setQuarantineFilter: (val) => {
    set({ quarantineFilterActive: val });
    get().fetchMatches();
  },

  setSubjectFilter: (subject) => {
    set({ selectedSubjectFilter: subject });
    get().fetchMatches();
  },

  setUserSubject: async (subjectName) => {
    try {
      if (!subjectName || !subjectName.trim()) return;
      const trimmed = subjectName.trim();
      const res = await authAPI.updateProfile({ subject: trimmed });
      set((state) => ({
        user: state.user ? { ...state.user, ...res.data.user, subject: trimmed } : state.user,
        selectedSubjectFilter: trimmed
      }));
      get().addToast('Subject Updated', `Set primary course to "${trimmed}".`, 'success');
      get().fetchMatches();
    } catch (err) {
      get().addToast('Error', 'Failed to set primary subject', 'danger');
    }
  },

  toggleShowQuarantined: () => set((state) => ({ showQuarantinedList: !state.showQuarantinedList })),

  openLedgerModal: () => set({ isLedgerModalOpen: true }),
  closeLedgerModal: () => set({ isLedgerModalOpen: false }),

  openInviteModal: (candidate) => set({ isInviteModalOpen: true, inviteCandidate: candidate }),
  closeInviteModal: () => set({ isInviteModalOpen: false, inviteCandidate: null }),

  openCancelModal: () => set({ isCancelModalOpen: true }),
  closeCancelModal: () => set({ isCancelModalOpen: false }),

  addToast: (title, message, type = 'info') => {
    const id = Date.now() + Math.random();
    set((state) => ({
      toasts: [...state.toasts, { id, title, message, type }]
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id)
      }));
    }, 4000);
  },

  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    })),

  // Socket Initialization & Invite Listener
  initSocketListeners: () => {
    const { user } = get();
    if (!user?._id) return;

    const socket = getSocket();
    if (socket.connected) {
      socket.emit('register_user', user._id);
    } else {
      socket.once('connect', () => {
        socket.emit('register_user', user._id);
      });
    }

    // Clean up any stale listeners first
    socket.off('invite_received');
    socket.off('invite_accepted_signal');
    socket.off('session_vote_update');
    socket.off('session_ended');

    // ONLY push notification to the specific buddy to whom the invite was sent!
    socket.on('invite_received', (payload) => {
      const currentUser = get().user;
      if (!currentUser || !currentUser._id) return;
      const myId = currentUser._id.toString();
      const targetId = (payload.recipientId?._id || payload.recipientId || '').toString();

      if (targetId && targetId === myId) {
        set({ pendingInvite: payload });
        get().addToast(
          'Study Invite Received!',
          `${payload.senderName || 'A peer'} invited you for ${payload.subject || 'study session'}.`,
          'info'
        );
      }
    });

    socket.on('invite_accepted_signal', (payload) => {
      const currentUser = get().user;
      if (!currentUser) return;
      const participants = payload.session?.participants || [];
      const isParticipant =
        participants.some((p) => (p._id || p).toString() === currentUser._id.toString()) ||
        payload.senderId?.toString() === currentUser._id.toString();
      if (isParticipant) {
        set({
          activeSession: payload.session,
          pendingInvite: null,
          activeTab: 'collab'
        });
        get().addToast(
          'Invite Accepted!',
          `${payload.acceptedByName || 'Your partner'} joined the study room!`,
          'success'
        );
      }
    });

    socket.on('session_vote_update', (payload) => {
      const { activeSession } = get();
      if (activeSession && activeSession._id === payload.sessionId) {
        set((state) => ({
          activeSession: {
            ...state.activeSession,
            endVotes: payload.votedUserIds || []
          }
        }));
        get().addToast(
          'Vote to End Session',
          `${payload.votesCount} of ${payload.totalParticipants} participants voted to conclude.`,
          'info'
        );
      }
    });

    socket.on('session_ended', (payload) => {
      const { activeSession } = get();
      if (activeSession && activeSession._id === payload.sessionId) {
        set((state) => ({
          activeSession: {
            ...state.activeSession,
            ...(payload.session || {}),
            status: 'completed'
          }
        }));
        get().addToast(
          '🎉 Session Finished!',
          `Unanimous vote reached! +${payload.bonusPoints || 10} points awarded to all members.`,
          'success'
        );
        // Refresh user reliability without overwriting activeSession!
        authAPI.getMe().then((res) => {
          set({ user: res.data, reliability: res.data.reliability || null });
        }).catch(() => {});
      }
    });
  },

  // Check Pending Invites from Backend
  checkPendingInvites: async () => {
    try {
      const res = await sessionAPI.getPendingInvitations();
      if (res.data && res.data.length > 0) {
        const inv = res.data[0];
        const sender = inv.participants[0] || {};
        set({
          pendingInvite: {
            sessionId: inv._id,
            session: inv,
            senderId: sender._id,
            senderName: sender.name,
            senderAvatar: sender.avatar,
            subject: inv.subject,
            title: inv.title,
            slot: inv.slot,
            note: inv.note
          }
        });
      }
    } catch (err) {
      console.warn('[Store] Could not check pending invites:', err.message);
    }
  },

  // Fetch Current Logged-in User
  fetchCurrentUser: async () => {
    try {
      set({ isLoadingUser: true });
      const res = await authAPI.getMe();
      set({
        user: res.data,
        reliability: res.data.reliability || null,
        isLoadingUser: false
      });
      get().initSocketListeners();
      get().fetchMatches();
      get().fetchCurrentSession();
      get().checkPendingInvites();
    } catch (err) {
      console.warn('[Store] Could not fetch user from backend, initializing fallback');
      set({ isLoadingUser: false });
    }
  },

  // Login
  login: async (email, password) => {
    try {
      const res = await authAPI.login(email, password);
      localStorage.setItem('studysync_token', res.data.token);
      set({
        user: res.data.user,
        reliability: res.data.user.reliability,
        token: res.data.token,
        isAuthModalOpen: false
      });
      get().addToast('Welcome Back', `Logged in as ${res.data.user.name}`, 'success');
      get().initSocketListeners();
      get().fetchMatches();
      get().fetchCurrentSession();
      get().checkPendingInvites();
    } catch (err) {
      get().addToast('Login Failed', err.response?.data?.error || 'Invalid credentials', 'danger');
    }
  },

  // Register
  register: async (userData) => {
    try {
      const res = await authAPI.register(userData);
      localStorage.setItem('studysync_token', res.data.token);
      set({
        user: res.data.user,
        reliability: res.data.user.reliability,
        token: res.data.token,
        isAuthModalOpen: false
      });
      get().addToast('Account Created!', `Welcome to StudySync, ${res.data.user.name}!`, 'success');
      get().initSocketListeners();
      get().fetchMatches();
      get().fetchCurrentSession();
      get().checkPendingInvites();
    } catch (err) {
      get().addToast('Registration Failed', err.response?.data?.error || 'Could not create account', 'danger');
    }
  },

  // Logout
  logout: () => {
    localStorage.removeItem('studysync_token');
    const socket = getSocket();
    socket.off('invite_received');
    socket.off('invite_accepted_signal');
    set({
      user: null,
      token: null,
      reliability: null,
      pendingInvite: null
    });
    get().addToast('Logged Out', 'You have been logged out.', 'info');
    get().fetchMatches();
  },

  // Save Persona Quiz
  updatePersona: async (quizData) => {
    try {
      const res = await authAPI.updateProfile(quizData);
      set((state) => ({
        user: { ...state.user, ...res.data.user }
      }));
      get().addToast('Persona Updated', 'Preferences calibrated! Compatibility scores recalculated.', 'success');
      set({ activeTab: 'dashboard' });
      get().fetchMatches();
    } catch (err) {
      get().addToast('Update Failed', 'Failed to save study persona', 'danger');
    }
  },

  // Add Subject
  addSubject: async (subjectName) => {
    try {
      if (!subjectName || !subjectName.trim()) return;
      const trimmed = subjectName.trim();
      const res = await authAPI.addSubject(trimmed);
      set((state) => ({
        user: state.user
          ? {
              ...state.user,
              subjects: res.data.subjects,
              subject: res.data.activeSubject
            }
          : state.user,
        selectedSubjectFilter: res.data.activeSubject
      }));
      get().addToast('Subject Added', `"${trimmed}" added to your study subjects.`, 'success');
      get().fetchMatches();
    } catch (err) {
      get().addToast('Failed', err.response?.data?.error || 'Could not add subject', 'danger');
    }
  },

  // Delete Subject
  deleteSubject: async (subjectName) => {
    try {
      const res = await authAPI.deleteSubject(subjectName);
      set((state) => ({
        user: state.user
          ? {
              ...state.user,
              subjects: res.data.subjects,
              subject: res.data.activeSubject
            }
          : state.user,
        selectedSubjectFilter: 'all'
      }));
      get().addToast('Subject Removed', `"${subjectName}" removed from your list.`, 'info');
      get().fetchMatches();
    } catch (err) {
      get().addToast('Failed', err.response?.data?.error || 'Could not remove subject', 'danger');
    }
  },

  // Fetch Matches from Express Backend
  fetchMatches: async () => {
    try {
      set({ isLoadingMatches: true });
      const { selectedSubjectFilter, quarantineFilterActive } = get();
      const res = await matchAPI.getMatches(selectedSubjectFilter, quarantineFilterActive);

      set({
        matches: res.data.matches || [],
        availableSubjects: res.data.availableSubjects || [],
        quarantinedCount: res.data.quarantinedCount || 0,
        quarantinedMatches: res.data.quarantined || [],
        isLoadingMatches: false
      });
    } catch (err) {
      console.error('[Store] Failed to fetch matches:', err);
      set({ isLoadingMatches: false });
    }
  },

  // Fetch Current Session
  fetchCurrentSession: async () => {
    try {
      if (get().activeSession?.status === 'completed') {
        return;
      }
      set({ isLoadingSession: true });
      const res = await sessionAPI.getCurrentSession();
      // Guard against race condition: if session became completed while fetch was in-flight, preserve it
      if (get().activeSession?.status === 'completed') {
        set({ isLoadingSession: false });
        return;
      }
      set({
        activeSession: res.data,
        isLoadingSession: false
      });
    } catch (err) {
      set({ isLoadingSession: false });
    }
  },

  // Toggle Shared Task Checkbox in Session
  toggleTask: async (taskId) => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.toggleTask(activeSession._id, taskId);

      // Update session task in store
      set((state) => ({
        activeSession: {
          ...state.activeSession,
          tasks: res.data.tasks
        },
        reliability: res.data.newScore !== null
          ? { ...state.reliability, score: res.data.newScore }
          : state.reliability
      }));

      if (res.data.scoreUpdated) {
        get().addToast('Task Completed', 'Earned +2 Reliability points for preparing material.', 'success');
      }
    } catch (err) {
      get().addToast('Error', 'Failed to toggle task', 'danger');
    }
  },

  // Add Custom Task
  addTask: async (title) => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.addTask(activeSession._id, title);
      set((state) => ({
        activeSession: {
          ...state.activeSession,
          tasks: res.data.tasks
        }
      }));
      get().addToast('Task Added', `"${title}" added to shared checklist.`, 'info');
    } catch (err) {
      get().addToast('Error', 'Failed to add task', 'danger');
    }
  },

  // Checkin to Session
  checkinSession: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.checkin(activeSession._id);
      if (res.data.newScore) {
        set((state) => ({
          reliability: { ...state.reliability, score: res.data.newScore }
        }));
      }
      get().addToast('🎉 Check-in Verified!', '+5 Reliability points awarded.', 'success');
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Notice', err.response?.data?.message || 'Check-in failed', 'info');
    }
  },

  // Cancel Session
  cancelSession: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.cancel(activeSession._id);
      if (res.data.newScore) {
        set((state) => ({
          reliability: { ...state.reliability, score: res.data.newScore }
        }));
      }
      get().addToast(
        res.data.penaltyApplied ? 'Cancellation Penalty' : 'Session Cancelled',
        res.data.message,
        res.data.penaltyApplied ? 'danger' : 'info'
      );
      get().closeCancelModal();
      get().fetchCurrentSession();
    } catch (err) {
      get().addToast('Error', 'Failed to cancel session', 'danger');
    }
  },

  // Create Study Session / Invite
  sendInvite: async (candidateId, proposedSlot, note) => {
    try {
      const { user } = get();
      const res = await sessionAPI.createSession({
        partnerId: candidateId,
        subject: user?.subject || 'Data Structures',
        slot: proposedSlot,
        note: note,
        title: `${user?.subject || 'CS 301'} Study Sprint`
      });

      // Transmit invite signal through socket
      try {
        const socket = getSocket();
        socket.emit('send_invite_signal', {
          sessionId: res.data._id,
          session: res.data,
          senderId: user?._id,
          senderName: user?.name,
          senderAvatar: user?.avatar,
          recipientId: candidateId,
          subject: user?.subject || 'Data Structures',
          slot: proposedSlot,
          note: note
        });
      } catch (e) {
        console.warn('[Store] Socket signal note:', e);
      }

      set({ activeSession: res.data });
      get().closeInviteModal();
      get().addToast(
        'Study Invite Sent!',
        'Collaboration room initialized! Awaiting peer acceptance.',
        'success'
      );
      set({ activeTab: 'collab' });
    } catch (err) {
      get().addToast('Error', 'Failed to send invite', 'danger');
    }
  },

  // Accept Study Invite
  acceptInvite: async (invite) => {
    try {
      const sessionId = invite.sessionId || invite._id;
      const res = await sessionAPI.acceptSession(sessionId);
      const updatedSession = res.data.session || res.data;
      const { user } = get();

      // Emit client-to-client acceptance signal
      try {
        const socket = getSocket();
        socket.emit('accept_invite_signal', {
          sessionId,
          senderId: invite.senderId,
          session: updatedSession,
          acceptedByName: user?.name,
          acceptedById: user?._id
        });
      } catch (e) {
        console.warn('[Store] Socket signal note:', e);
      }

      set({
        activeSession: updatedSession,
        pendingInvite: null,
        activeTab: 'collab'
      });
      get().addToast('Session Connected!', 'You are now connected with your study partner.', 'success');
    } catch (err) {
      console.error('[Store] Accept invite error:', err);
      get().addToast('Error', err.response?.data?.error || 'Failed to accept invitation', 'danger');
    }
  },

  // Decline Study Invite
  declineInvite: async (invite) => {
    try {
      const sessionId = invite.sessionId || invite._id;
      if (sessionId) {
        await sessionAPI.declineSession(sessionId);
      }
      set({ pendingInvite: null });
      get().addToast('Invite Declined', 'Study invitation was declined.', 'info');
    } catch (err) {
      set({ pendingInvite: null });
    }
  },

  // Invite Additional Peer to Existing Active Session
  invitePeerToSession: async (candidateId, proposedSlot, note) => {
    try {
      const { activeSession, user } = get();
      if (!activeSession) return;

      const res = await sessionAPI.invitePeer(activeSession._id, {
        partnerId: candidateId,
        slot: proposedSlot || activeSession.slot,
        note: note || `Join our group study session for ${activeSession.subject}!`
      });

      // Emit client-to-client invite signal strictly to that recipient
      try {
        const socket = getSocket();
        socket.emit('send_invite_signal', {
          sessionId: activeSession._id,
          session: res.data.session,
          senderId: user?._id,
          senderName: user?.name,
          senderAvatar: user?.avatar,
          recipientId: candidateId,
          subject: activeSession.subject,
          slot: proposedSlot || activeSession.slot,
          note: note
        });
      } catch (e) {
        console.warn('[Store] Socket signal note:', e);
      }

      set({ activeSession: res.data.session });
      get().closeInviteModal();
      get().addToast('Invite Sent!', 'Invitation dispatched to peer.', 'success');
    } catch (err) {
      get().addToast('Error', err.response?.data?.error || 'Failed to invite peer', 'danger');
    }
  },

  // Vote to End Session (Unanimous Vote System)
  voteEndSession: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.voteEndSession(activeSession._id);
      const isConcluded = res.data.allVoted || res.data.session?.status === 'completed';
      set({
        activeSession: {
          ...res.data.session,
          status: isConcluded ? 'completed' : res.data.session?.status
        }
      });

      if (isConcluded) {
        get().addToast('🎉 Session Ended!', 'All members voted to finish! +10 Reliability Points awarded.', 'success');
        authAPI.getMe().then((uRes) => {
          set({ user: uRes.data, reliability: uRes.data.reliability || null });
        }).catch(() => {});
      } else {
        get().addToast('Vote Recorded', `Voted to end session (${res.data.votesCount}/${res.data.totalParticipants} voted).`, 'info');
      }
    } catch (err) {
      get().addToast('Error', err.response?.data?.error || 'Could not record vote', 'danger');
    }
  },

  // Cancel Vote to End Session
  cancelVoteEnd: async () => {
    try {
      const { activeSession } = get();
      if (!activeSession) return;

      const res = await sessionAPI.cancelVoteEnd(activeSession._id);
      set({ activeSession: res.data.session });
      get().addToast('Vote Withdrawn', 'You revoked your vote to end the session.', 'info');
    } catch (err) {
      get().addToast('Error', err.response?.data?.error || 'Could not revoke vote', 'danger');
    }
  },

  // Exit from study room and clear active session
  exitSession: () => {
    const { activeSession } = get();
    if (activeSession?._id) {
      try {
        const socket = getSocket();
        socket.emit('leave_room', activeSession._id);
      } catch (e) {
        console.warn('[Store] Socket leave room note:', e);
      }
    }
    set({
      activeSession: null,
      activeTab: 'dashboard'
    });
  }
}));
