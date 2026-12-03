import React, { useEffect, useMemo, useState } from 'react';
import {
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Edit3,
  FileText,
  Home,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  RefreshCw,
  Settings,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { AuthView, PENDING_USERNAME_KEY } from './components/AuthView';
import { BrandLogo } from './components/BrandLogo';
import { ChallengesRewardsView } from './components/ChallengesRewardsView';
import { DashboardView, type AppSection } from './components/DashboardView';
import { DeleteAccountModal } from './components/DeleteAccountModal';
import { EducationOnboarding } from './components/EducationOnboarding';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FriendsView } from './components/FriendsView';
import { GlobalBrandStrip } from './components/GlobalBrandStrip';
import { LandingPage } from './components/LandingPage';
import { LibraryView } from './components/LibraryView';
import { ProfileEditModal } from './components/ProfileEditModal';
import { SettingsView } from './components/SettingsView';
import { AskAiTool } from './components/tools/AskAiTool';
import { SmartNotesTool } from './components/tools/SmartNotesTool';
import { SmartQuizTool } from './components/tools/SmartQuizTool';
import { StudyRemixTool } from './components/tools/StudyRemixTool';
import { TeachBackTool } from './components/tools/TeachBackTool';
import { VivaPrepTool } from './components/tools/VivaPrepTool';
import { UserAvatar } from './components/UserAvatar';
import { VibeTogetherView } from './components/vibe/VibeTogetherView';
import { auth, googleProvider, testConnection } from './services/firebaseClient';
import {
  checkUsernameAvailability,
  createChallengeDoc,
  createLibraryItem,
  createStudyRoomDoc,
  deleteAllUserAccountData,
  fetchUserProfile,
  inviteFriendToRoomDoc,
  lookupFriendByCode,
  lookupUserByEmail,
  lookupUserByUsername,
  removeLibraryItem,
  removeOrCancelFriendRequestDoc,
  respondFriendRequestDoc,
  saveUserProfile,
  sendFriendRequestDoc,
  subscribeChallenges,
  subscribeFriendRequests,
  subscribeLibraryItems,
  subscribeStudyRooms,
  updateLibraryItemFields,
} from './services/firestoreData';
import { studyApi } from './services/studyApi';
import type {
  EducationConfig,
  FriendRequestRecord,
  LearnerProfile,
  LibraryItem,
  RoomCapabilities,
  StudyChallenge,
  StudyRoomSummary,
  ThemeMode,
} from './types/study';
import {
  applyProgressAction,
  generateDefaultUsername,
  generateFriendCode,
  generateRoomCode,
  getRoomDurationOptions,
  isValidUsername,
  normalizeUsername,
  type ProgressAction,
} from './utils/learningLogic';

const THEME_STORAGE_KEY = 'studyxvibe_theme';

const PREVIEW_PROFILE: LearnerProfile = {
  uid: 'preview-learner',
  displayName: 'Ananya',
  username: 'ananya_cs',
  themeMode: 'light',
  friendCode: 'ANAN-4021',
  educationCategory: 'higher',
  educationStage: 'Undergraduate',
  streamOrCourse: 'Computer Science',
  boardOrSemester: 'Semester 4',
  subjects: ['Algorithms', 'Operating Systems', 'Linear Algebra'],
  interests: ['Visual Diagrams', 'Group Sprints'],
  isMinorSafeMode: false,
  xp: 185,
  streakDays: 4,
  dailyGoalMinutes: 30,
  dailyProgressMinutes: 18,
  completedTopics: 3,
  sessionsJoined: 2,
  badges: ['first_spark', 'remix_creator'],
};

const PREVIEW_LIBRARY: LibraryItem[] = [
  {
    id: 'preview_note_1',
    ownerId: 'preview-learner',
    itemType: 'notes',
    title: 'Graph Traversal: BFS vs DFS Revision Sheet',
    subject: 'Algorithms',
    educationStage: 'Undergraduate',
    summary: 'Queue vs stack intuition, time complexity O(V + E), and shortest-path applications.',
    contentMarkdown:
      '## Overview\nBreadth-First Search (BFS) explores level by level using a queue, while Depth-First Search (DFS) explores as far as possible along each branch using recursion or a stack.\n\n## Key Takeaways\n- **BFS** guarantees shortest paths in unweighted graphs.\n- **DFS** excels at cycle detection, topological sorting, and connected components.\n- Both run in **O(V + E)** time with adjacency lists.',
    isFavorite: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function AppContent() {
  const queryParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const isAutostartPreview = queryParams.get('autostart') === '1';
  const roomParam = queryParams.get('room');
  const previewGuestId = queryParams.get('guest')?.trim();
  const previewGuestName = queryParams.get('name')?.trim();

  const effectivePreviewProfile = useMemo<LearnerProfile>(
    () =>
      previewGuestId || previewGuestName
        ? {
            ...PREVIEW_PROFILE,
            uid: previewGuestId ? `preview-${previewGuestId}` : PREVIEW_PROFILE.uid,
            displayName: previewGuestName || `Guest ${previewGuestId || 'Peer'}`,
            username: previewGuestId ? `guest_${previewGuestId.toLowerCase()}` : 'guest_peer',
          }
        : PREVIEW_PROFILE,
    [previewGuestId, previewGuestName],
  );

  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialTheme);
  const [authReady, setAuthReady] = useState(isAutostartPreview);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [publicView, setPublicView] = useState<'landing' | 'login' | 'signup'>('landing');
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<LearnerProfile | null>(
    isAutostartPreview ? effectivePreviewProfile : null,
  );
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [editingPreferences, setEditingPreferences] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const [section, setSection] = useState<AppSection>(roomParam ? 'vibe_together' : 'dashboard');
  const [prefillTopic, setPrefillTopic] = useState<{ topic: string; subject: string } | null>(null);
  const [pendingRoomJoinCode, setPendingRoomJoinCode] = useState<string | null>(roomParam);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(
    isAutostartPreview ? PREVIEW_LIBRARY : [],
  );
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestRecord[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestRecord[]>([]);
  const [studyRooms, setStudyRooms] = useState<StudyRoomSummary[]>([]);
  const [challenges, setChallenges] = useState<StudyChallenge[]>([]);
  const [roomCapabilities, setRoomCapabilities] = useState<RoomCapabilities>({
    provider: 'webrtc',
    maxDurationMinutes: 240,
    supportedDurations: getRoomDurationOptions(false),
    requiresLiveKitForExtendedDuration: true,
    notice:
      'Built-in WebRTC study rooms support up to 4 hours (1h, 2h, 4h) reliably. Configure LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in Secrets to unlock 6h–8h SFU sessions.',
  });
  const [recentActivities, setRecentActivities] = useState<
    Array<{ id: string; label: string; time: string }>
  >(
    isAutostartPreview
      ? [
          {
            id: 'act_1',
            label: 'Saved BFS vs DFS Revision Sheet to My Library',
            time: 'Today',
          },
        ]
      : [],
  );
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    studyApi
      .getRoomCapabilities()
      .then((caps) => setRoomCapabilities(caps))
      .catch(() => {
        // Keep safe 4h WebRTC fallback capabilities if request fails
      });
  }, []);

  // Sync Tailwind .dark class on <html> and localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  useEffect(() => {
    testConnection();
    if (isAutostartPreview) return;

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setNeedsOnboarding(false);
        setAuthReady(true);
        return;
      }

      if (user.emailVerified) {
        try {
          const existingProfile = await fetchUserProfile(user.uid);
          if (existingProfile) {
            setProfile(existingProfile);
            setThemeMode(existingProfile.themeMode === 'dark' ? 'dark' : 'light');
            setNeedsOnboarding(false);
          } else {
            setNeedsOnboarding(true);
          }
        } catch {
          setNeedsOnboarding(true);
        }
      } else {
        setNeedsOnboarding(true);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, [isAutostartPreview]);

  // Attach Firestore real-time listeners only when verified user + profile are ready
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || !profile || isAutostartPreview) {
      return;
    }
    const unsubLib = subscribeLibraryItems(firebaseUser.uid, setLibraryItems);
    const unsubFriends = subscribeFriendRequests(firebaseUser.uid, (inc, out) => {
      setIncomingRequests(inc);
      setOutgoingRequests(out);
    });
    const unsubRooms = subscribeStudyRooms(firebaseUser.uid, setStudyRooms);
    const unsubChallenges = subscribeChallenges(firebaseUser.uid, setChallenges);

    return () => {
      unsubLib();
      unsubFriends();
      unsubRooms();
      unsubChallenges();
    };
  }, [firebaseUser, profile, isAutostartPreview]);

  const handleCompleteOnboarding = async (
    config: EducationConfig & { dailyGoalMinutes: number },
  ) => {
    const isNew = !profile;
    const uid = firebaseUser?.uid || PREVIEW_PROFILE.uid;
    const displayName =
      profile?.displayName ||
      firebaseUser?.displayName ||
      firebaseUser?.email?.split('@')[0] ||
      'Learner';

    let chosenUsername = profile?.username || '';
    if (!chosenUsername) {
      let pendingRaw = '';
      try {
        pendingRaw = window.localStorage.getItem(PENDING_USERNAME_KEY) || '';
        window.localStorage.removeItem(PENDING_USERNAME_KEY);
      } catch {
        pendingRaw = '';
      }
      const normalized = normalizeUsername(pendingRaw);
      const baseCandidate = isValidUsername(normalized)
        ? normalized
        : generateDefaultUsername(displayName, uid);

      if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
        try {
          const check = await checkUsernameAvailability(baseCandidate, uid);
          chosenUsername = check.available
            ? baseCandidate
            : generateDefaultUsername(baseCandidate, uid);
        } catch {
          chosenUsername = baseCandidate;
        }
      } else {
        chosenUsername = baseCandidate;
      }
    }

    const resolvedTheme: ThemeMode = isNew ? 'light' : profile?.themeMode ?? themeMode;
    setThemeMode(resolvedTheme);

    const nextProfile: LearnerProfile = {
      uid,
      displayName,
      username: chosenUsername,
      photoUrl: profile?.photoUrl,
      themeMode: resolvedTheme,
      friendCode: profile?.friendCode || generateFriendCode(displayName, uid),
      ...config,
      xp: profile?.xp ?? 0,
      streakDays: profile?.streakDays ?? 1,
      dailyGoalMinutes: config.dailyGoalMinutes,
      dailyProgressMinutes: profile?.dailyProgressMinutes ?? 0,
      completedTopics: profile?.completedTopics ?? 0,
      sessionsJoined: profile?.sessionsJoined ?? 0,
      badges: profile?.badges ?? [],
      createdAt: profile?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setProfile(nextProfile);
    setNeedsOnboarding(false);
    setEditingPreferences(false);

    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await saveUserProfile(nextProfile, firebaseUser.email || '', true, isNew);
    }
    showToast('Learning profile updated.');
  };

  const handleSaveProfileDetails = async (patch: {
    displayName: string;
    username: string;
    photoUrl?: string;
  }) => {
    if (!profile) return;
    const prevUsername = profile.username;
    const updated: LearnerProfile = {
      ...profile,
      displayName: patch.displayName,
      username: patch.username,
      photoUrl: patch.photoUrl,
      updatedAt: new Date().toISOString(),
    };
    setProfile(updated);

    if (firebaseUser && !isAutostartPreview) {
      await updateProfile(firebaseUser, { displayName: patch.displayName }).catch(() => {});
      if (firebaseUser.emailVerified) {
        await saveUserProfile(
          updated,
          firebaseUser.email || '',
          true,
          false,
          prevUsername,
        );
      }
    }
    showToast('Profile details saved.');
  };

  const handleThemeChange = async (nextTheme: ThemeMode) => {
    setThemeMode(nextTheme);
    if (!profile) return;
    const updated: LearnerProfile = {
      ...profile,
      themeMode: nextTheme,
      updatedAt: new Date().toISOString(),
    };
    setProfile(updated);
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await saveUserProfile(updated, firebaseUser.email || '', true, false);
    }
    showToast(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} Mode.`);
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    if (!isAutostartPreview) {
      await signOut(auth);
      setPublicView('landing');
    } else {
      showToast('Preview mode session reset.');
    }
  };

  const handleConfirmDeleteAccount = async (
    password?: string,
    useGoogleReauth = false,
  ) => {
    const user = auth.currentUser;
    if (!user) return;

    if (useGoogleReauth) {
      await reauthenticateWithPopup(user, googleProvider);
    } else if (password && user.email) {
      const cred = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, cred);
    }

    await deleteAllUserAccountData(user.uid, user.email || '', profile);
    await deleteUser(user);
    setDeleteAccountOpen(false);
    setMobileMenuOpen(false);
    setProfile(null);
    setThemeMode('light');
    setPublicView('landing');
    showToast('Your account has been permanently deleted.');
  };

  const recordProgress = async (type: ProgressAction['type'], customMinutes?: number) => {
    if (!profile) return;
    const updated = applyProgressAction(profile, { type, minutesSpent: customMinutes });
    setProfile(updated);

    const labelMap: Record<ProgressAction['type'], string> = {
      notes: 'Generated Smart Notes',
      ask: 'Asked AI Tutor',
      quiz: 'Completed Smart Quiz',
      viva: 'Practised Viva Prep',
      remix: 'Created a Study Remix Pack',
      teach_back: 'Completed Teach-Back Coaching',
      session: 'Joined a Vibe Together Room',
    };
    setRecentActivities((prev) => [
      {
        id: `act_${Date.now()}`,
        label: labelMap[type],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 9),
    ]);

    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await saveUserProfile(updated, firebaseUser.email || '', true, false);
    }
  };

  const handleSaveToLibrary = async (
    item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    const ownerId = firebaseUser?.uid || profile?.uid || 'preview-learner';
    const newItem: LibraryItem = {
      ...item,
      id: `lib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await createLibraryItem(newItem);
    } else {
      setLibraryItems((prev) => [newItem, ...prev]);
    }
    showToast(`Saved "${newItem.title}" to My Library.`);
  };

  const handleUpdateLibraryItem = async (
    id: string,
    patch: Partial<Pick<LibraryItem, 'title' | 'isFavorite'>>,
  ) => {
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await updateLibraryItemFields(id, patch);
    } else {
      setLibraryItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
        ),
      );
    }
  };

  const handleDeleteLibraryItem = async (id: string) => {
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await removeLibraryItem(id);
    } else {
      setLibraryItems((prev) => prev.filter((item) => item.id !== id));
    }
    showToast('Removed item from My Library.');
  };

  const handlePersistRoom = async (room: StudyRoomSummary) => {
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await createStudyRoomDoc(room);
    } else {
      setStudyRooms((prev) => [room, ...prev]);
    }
  };

  const handleQuickCreateRoom = async (
    title: string,
    subject: string,
    durationMinutes = 60,
  ) => {
    if (!profile) return;
    const roomCode = generateRoomCode();
    try {
      const created = await studyApi.createServerRoom({
        roomCode,
        title,
        subject,
        ownerUid: profile.uid,
        ownerName: profile.displayName,
        durationMinutes,
        isPrivate: true,
      });
      await handlePersistRoom({
        id: `room_${roomCode}`,
        roomCode,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        title,
        subject,
        durationMinutes: created.durationMinutes,
        isPrivate: true,
        allowedUids: [profile.uid],
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setPendingRoomJoinCode(roomCode);
      setSection('vibe_together');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start room.');
    }
  };

  const handleInviteFriendToRoom = async (friendUid: string, friendName: string) => {
    if (!profile) return;
    const roomCode = generateRoomCode();
    const title = `${profile.displayName} & ${friendName} Study Session`;
    const subject = profile.subjects[0] || 'General Study';
    const created = await studyApi.createServerRoom({
      roomCode,
      title,
      subject,
      ownerUid: profile.uid,
      ownerName: profile.displayName,
      durationMinutes: 60,
      isPrivate: true,
      invitedUids: [friendUid],
    });
    const roomDoc: StudyRoomSummary = {
      id: `room_${roomCode}`,
      roomCode,
      ownerId: profile.uid,
      ownerName: profile.displayName,
      title,
      subject,
      durationMinutes: created.durationMinutes,
      isPrivate: true,
      allowedUids: [profile.uid, friendUid],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await createStudyRoomDoc(roomDoc);
      await inviteFriendToRoomDoc(roomDoc.id, [profile.uid, friendUid]);
    } else {
      setStudyRooms((prev) => [roomDoc, ...prev]);
    }
    setPendingRoomJoinCode(roomCode);
    setSection('vibe_together');
    showToast(`Created private room ${roomCode} for you and ${friendName}.`);
  };

  const handleCreateChallenge = async (payload: {
    subject: string;
    topic: string;
    score: number;
    totalQuestions: number;
  }) => {
    if (!profile) return;
    const challenge: StudyChallenge = {
      id: `chal_${Date.now()}`,
      creatorId: profile.uid,
      creatorName: profile.displayName,
      subject: payload.subject,
      topic: payload.topic,
      creatorScore: payload.score,
      totalQuestions: payload.totalQuestions,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
      await createChallengeDoc(challenge);
    } else {
      setChallenges((prev) => [challenge, ...prev]);
    }
    showToast('Published quiz to Vibe Challenges.');
  };

  // Loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1526] flex items-center justify-center">
        <div className="text-center space-y-3">
          <BrandLogo size="lg" />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading your study space...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated Public Flow
  if (!firebaseUser && !isAutostartPreview) {
    if (publicView === 'landing') {
      return (
        <LandingPage
          onGetStarted={() => setPublicView('signup')}
          onSignIn={() => setPublicView('login')}
        />
      );
    }
    return (
      <AuthView
        initialMode={publicView === 'signup' ? 'signup' : 'login'}
        onBack={() => setPublicView('landing')}
        onAuthNotice={(msg) => setAuthNotice(msg)}
      />
    );
  }

  // Education Level Onboarding / Preference Editor
  if ((needsOnboarding || editingPreferences || !profile) && !isAutostartPreview) {
    const displayName =
      profile?.displayName ||
      firebaseUser?.displayName ||
      firebaseUser?.email?.split('@')[0] ||
      'Learner';

    return (
      <EducationOnboarding
        displayName={displayName}
        initialConfig={profile ?? undefined}
        isEditing={editingPreferences}
        onComplete={handleCompleteOnboarding}
        onCancel={() => setEditingPreferences(false)}
      />
    );
  }

  if (editingPreferences && profile) {
    return (
      <EducationOnboarding
        displayName={profile.displayName}
        initialConfig={profile}
        isEditing={true}
        onComplete={handleCompleteOnboarding}
        onCancel={() => setEditingPreferences(false)}
      />
    );
  }

  const activeProfile = profile || PREVIEW_PROFILE;

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, accent: 'text-[#1D63DC]' },
    { id: 'vibe_together', label: 'Vibe Together', icon: Video, accent: 'text-[#0D9488]' },
    { id: 'notes', label: 'Smart Notes', icon: FileText, accent: 'text-[#1D63DC]' },
    { id: 'ask', label: 'Ask AI', icon: MessageSquare, accent: 'text-[#0D9488]' },
    { id: 'quiz', label: 'Smart Quiz', icon: CheckCircle2, accent: 'text-[#4B5D2A]' },
    { id: 'viva', label: 'Viva Prep', icon: Mic, accent: 'text-[#1D63DC]' },
    { id: 'remix', label: 'Study Remix', icon: Layers, accent: 'text-[#E86A52]' },
    { id: 'teach_back', label: 'Teach-Back', icon: Sparkles, accent: 'text-[#F59E0B]' },
    { id: 'library', label: 'My Library', icon: BookOpen, accent: 'text-[#1D63DC]' },
    { id: 'challenges', label: 'Vibe Challenges', icon: Swords, accent: 'text-[#E86A52]' },
    { id: 'rewards', label: 'Vibe Rewards', icon: Award, accent: 'text-[#F59E0B]' },
    { id: 'friends', label: 'Friends', icon: Users, accent: 'text-[#0D9488]' },
  ];

  const activeNavLabel =
    section === 'settings'
      ? 'Settings'
      : navItems.find((n) => n.id === section)?.label || 'Dashboard';

  const isGoogleAccount = Boolean(
    firebaseUser?.providerData?.some((p) => p.providerId === 'google.com'),
  );

  const renderSidebarBody = (onItemClick?: () => void) => (
    <div className="flex flex-col h-full">
      {/* Top Profile Section inside Sidebar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-50/60 via-white to-teal-50/50 dark:from-[#0F2442]/60 dark:via-slate-900 dark:to-slate-900">
        <div className="flex items-center gap-3 mb-3">
          <UserAvatar
            name={activeProfile.displayName}
            photoUrl={activeProfile.photoUrl}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white truncate">
              {activeProfile.displayName}
            </p>
            <p className="text-xs font-mono text-[#0D9488] dark:text-teal-300 truncate">
              @{activeProfile.username}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onItemClick?.();
            setEditProfileOpen(true);
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl text-[#0F2442] dark:text-slate-100 hover:border-[#1D63DC] hover:text-[#1D63DC] dark:hover:text-sky-400 transition-colors cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Profile
        </button>
      </div>

      {/* Main Navigation Links */}
      <nav
        className="flex-1 p-3 space-y-1 overflow-y-auto"
        aria-label="Workspace navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                onItemClick?.();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0F2442] dark:bg-[#1D63DC] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F2442] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : item.accent}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Separated Controls: Settings, Delete Account, Log Out */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setSection('settings');
            onItemClick?.();
          }}
          className={`w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            section === 'settings'
              ? 'bg-[#0F2442] dark:bg-[#1D63DC] text-white'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Settings</span>
        </button>

        {!isAutostartPreview && (
          <button
            type="button"
            onClick={() => {
              onItemClick?.();
              setDeleteAccountOpen(true);
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Delete Account</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1526] text-[#0F2442] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setSection('dashboard')}
            className="cursor-pointer"
          >
            <BrandLogo size="sm" />
          </button>
        </div>
        <div className="flex-1 min-h-0">{renderSidebarBody()}</div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Global Red+Yellow+Pink studyXvibe Brand Header */}
        <GlobalBrandStrip
          compact
          onLogoClick={() => setSection('dashboard')}
          rightSlot={
            <button
              type="button"
              onClick={() => setSection('vibe_together')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F2442] text-white text-xs font-semibold rounded-xl hover:bg-[#173561] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <Video className="w-3.5 h-3.5 text-teal-300" />
              Vibe Together
            </button>
          }
        />

        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-white cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <p className="text-sm font-semibold text-[#0F2442] dark:text-white truncate">
              {activeNavLabel}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <span className="hidden sm:inline font-medium">{activeProfile.educationStage}</span>
          </div>
        </header>

        {/* Email Verification Notice */}
        {firebaseUser && !firebaseUser.emailVerified && !isAutostartPreview && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-800 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
            <span>
              {authNotice ||
                `Verify ${firebaseUser.email} to enable cloud sync across devices. Check your inbox for the verification link.`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await sendEmailVerification(firebaseUser);
                  showToast('Verification email resent.');
                }}
                className="px-3 py-1 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded-lg font-semibold cursor-pointer"
              >
                Resend Link
              </button>
              <button
                type="button"
                onClick={async () => {
                  await reload(firebaseUser);
                  if (auth.currentUser?.emailVerified) {
                    setFirebaseUser({ ...auth.currentUser });
                    await saveUserProfile(
                      activeProfile,
                      auth.currentUser.email || '',
                      true,
                      true,
                    );
                    showToast('Email verified! Cloud sync is now active.');
                  } else {
                    showToast('Not verified yet—please click the link in your email first.');
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1 bg-[#0F2442] text-white rounded-lg font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                I&apos;ve Verified
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {section === 'dashboard' && (
            <DashboardView
              profile={activeProfile}
              libraryItems={libraryItems}
              rooms={studyRooms}
              roomCapabilities={roomCapabilities}
              recentActivities={recentActivities}
              onNavigate={(target, prefill) => {
                setPrefillTopic(prefill ?? null);
                setSection(target);
              }}
              onEditPreferences={() => setEditingPreferences(true)}
              onQuickCreateRoom={handleQuickCreateRoom}
              onJoinRoomByCode={(code) => {
                setPendingRoomJoinCode(code);
                setSection('vibe_together');
              }}
            />
          )}

          {section === 'notes' && (
            <SmartNotesTool
              profile={activeProfile}
              prefill={prefillTopic}
              onSaveToLibrary={handleSaveToLibrary}
              onProgress={() => recordProgress('notes')}
            />
          )}

          {section === 'ask' && (
            <AskAiTool
              profile={activeProfile}
              prefill={prefillTopic}
              onProgress={() => recordProgress('ask')}
            />
          )}

          {section === 'quiz' && (
            <SmartQuizTool
              profile={activeProfile}
              prefill={prefillTopic}
              onSaveToLibrary={handleSaveToLibrary}
              onCreateChallenge={handleCreateChallenge}
              onProgress={() => recordProgress('quiz')}
            />
          )}

          {section === 'viva' && (
            <VivaPrepTool
              profile={activeProfile}
              onSaveToLibrary={handleSaveToLibrary}
              onProgress={() => recordProgress('viva')}
            />
          )}

          {section === 'remix' && (
            <StudyRemixTool
              profile={activeProfile}
              prefill={prefillTopic}
              onSaveToLibrary={handleSaveToLibrary}
              onProgress={() => recordProgress('remix')}
            />
          )}

          {section === 'teach_back' && (
            <TeachBackTool
              profile={activeProfile}
              prefill={prefillTopic}
              onSaveToLibrary={handleSaveToLibrary}
              onProgress={() => recordProgress('teach_back')}
            />
          )}

          {section === 'vibe_together' && (
            <VibeTogetherView
              profile={activeProfile}
              savedRooms={studyRooms}
              initialJoinCode={pendingRoomJoinCode}
              capabilities={roomCapabilities}
              onPersistRoom={handlePersistRoom}
              onSaveToLibrary={handleSaveToLibrary}
              onProgress={() => recordProgress('session')}
            />
          )}

          {section === 'library' && (
            <LibraryView
              profile={activeProfile}
              items={libraryItems}
              onCreateItem={handleSaveToLibrary}
              onUpdateItem={handleUpdateLibraryItem}
              onDeleteItem={handleDeleteLibraryItem}
            />
          )}

          {(section === 'challenges' || section === 'rewards') && (
            <ChallengesRewardsView
              mode={section}
              profile={activeProfile}
              challenges={challenges}
              onStartDailyQuiz={(sub, top) => {
                setPrefillTopic({ subject: sub, topic: top });
                setSection('quiz');
              }}
              onCompleteTimedTask={(mins) => recordProgress('notes', mins)}
            />
          )}

          {section === 'friends' && (
            <FriendsView
              profile={activeProfile}
              userEmail={firebaseUser?.email || ''}
              incomingRequests={incomingRequests}
              outgoingRequests={outgoingRequests}
              onLookupByEmail={lookupUserByEmail}
              onLookupByUsername={lookupUserByUsername}
              onLookupFriendCode={lookupFriendByCode}
              onSendFriendRequest={async (target) => {
                await sendFriendRequestDoc({
                  id: `fr_${activeProfile.uid}_${target.uid}`,
                  fromUid: activeProfile.uid,
                  fromName: activeProfile.displayName,
                  fromUsername: activeProfile.username,
                  fromPhotoUrl: activeProfile.photoUrl,
                  fromCode: activeProfile.friendCode,
                  toUid: target.uid,
                  toName: target.displayName,
                  toUsername: target.username,
                  toPhotoUrl: target.photoUrl,
                  toCode: target.friendCode,
                });
              }}
              onRespondRequest={respondFriendRequestDoc}
              onRemoveOrCancelRequest={removeOrCancelFriendRequestDoc}
              onInviteFriendToStudyRoom={handleInviteFriendToRoom}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              profile={activeProfile}
              themeMode={themeMode}
              isPreviewMode={isAutostartPreview}
              onChangeTheme={handleThemeChange}
              onOpenEditProfile={() => setEditProfileOpen(true)}
              onOpenEditLevel={() => setEditingPreferences(true)}
              onSignOut={handleSignOut}
              onOpenDeleteAccount={() => setDeleteAccountOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Drawer (opens via 3-line menu button) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-[#0F2442]/50 backdrop-blur-xs flex">
          <div className="w-72 bg-white dark:bg-slate-900 h-full flex flex-col shadow-xl border-r border-slate-200 dark:border-slate-800">
            <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <BrandLogo size="sm" />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              {renderSidebarBody(() => setMobileMenuOpen(false))}
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Edit Profile Modal */}
      {editProfileOpen && (
        <ProfileEditModal
          profile={activeProfile}
          onCheckUsername={async (uname) => {
            if (firebaseUser && firebaseUser.emailVerified && !isAutostartPreview) {
              return checkUsernameAvailability(uname, activeProfile.uid);
            }
            return { available: true, normalized: uname };
          }}
          onSaveProfile={handleSaveProfileDetails}
          onOpenLearningPreferences={() => setEditingPreferences(true)}
          onClose={() => setEditProfileOpen(false)}
        />
      )}

      {/* Permanent Account Deletion Modal */}
      {deleteAccountOpen && firebaseUser && (
        <DeleteAccountModal
          userEmail={firebaseUser.email || ''}
          isGoogleAccount={isGoogleAccount}
          onConfirmDelete={handleConfirmDeleteAccount}
          onClose={() => setDeleteAccountOpen(false)}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#0F2442] dark:bg-[#1D63DC] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
