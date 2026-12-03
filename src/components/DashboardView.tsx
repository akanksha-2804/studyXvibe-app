import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FileText,
  Flame,
  Layers,
  MessageSquare,
  Mic,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Target,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import type {
  LearnerProfile,
  LibraryItem,
  RoomCapabilities,
  StudyRoomSummary,
} from '../types/study';
import { getRecommendedTopicsForProfile } from '../utils/learningLogic';
import { UserAvatar } from './UserAvatar';

export type AppSection =
  | 'dashboard'
  | 'notes'
  | 'ask'
  | 'quiz'
  | 'viva'
  | 'remix'
  | 'teach_back'
  | 'vibe_together'
  | 'challenges'
  | 'rewards'
  | 'library'
  | 'friends'
  | 'settings';

interface DashboardViewProps {
  profile: LearnerProfile;
  libraryItems: LibraryItem[];
  rooms: StudyRoomSummary[];
  roomCapabilities: RoomCapabilities;
  recentActivities: Array<{ id: string; label: string; time: string }>;
  onNavigate: (section: AppSection, prefillTopic?: { topic: string; subject: string }) => void;
  onEditPreferences: () => void;
  onQuickCreateRoom: (title: string, subject: string, durationMinutes: number) => void;
  onJoinRoomByCode: (code: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  libraryItems,
  rooms,
  roomCapabilities,
  recentActivities,
  onNavigate,
  onEditPreferences,
  onQuickCreateRoom,
  onJoinRoomByCode,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [roomTitle, setRoomTitle] = useState('');
  const [roomSubject, setRoomSubject] = useState(profile.subjects[0] || 'General Study');
  const [roomDuration, setRoomDuration] = useState(
    roomCapabilities.supportedDurations[0]?.minutes ?? 60,
  );

  const recommended = getRecommendedTopicsForProfile(profile);
  const goalPct = Math.min(
    100,
    Math.round((profile.dailyProgressMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100),
  );
  const latestItem = libraryItems[0];

  const aiTools = [
    {
      id: 'notes' as AppSection,
      title: 'Smart Notes Generator',
      desc: 'Short, detailed, exam-oriented, or last-minute notes with PDF, DOCX & TXT export.',
      icon: FileText,
      cardClass:
        'bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] border-[#1E40AF] shadow-blue-900/15',
    },
    {
      id: 'ask' as AppSection,
      title: 'Ask AI Tutor',
      desc: 'Simple, example-based, story, or exam-ready step-by-step Gemini tutor.',
      icon: MessageSquare,
      cardClass:
        'bg-gradient-to-br from-[#0F766E] to-[#115E59] border-[#0D9488] shadow-teal-900/15',
    },
    {
      id: 'quiz' as AppSection,
      title: 'Smart Quiz Generator',
      desc: 'MCQs, True/False, blanks & short answers with weak-topic review.',
      icon: CheckCircle2,
      cardClass:
        'bg-gradient-to-br from-[#4D6328] to-[#364A18] border-[#4B5D2A] shadow-lime-950/15',
    },
    {
      id: 'viva' as AppSection,
      title: 'Viva Preparation',
      desc: 'Conversational oral practice with real-time AI examiner feedback.',
      icon: Mic,
      cardClass:
        'bg-gradient-to-br from-[#DC2626] to-[#BE123C] border-[#E11D48] shadow-rose-900/15',
    },
    {
      id: 'remix' as AppSection,
      title: 'Study Remix',
      desc: 'Transform one PDF into notes, flashcards, MCQs, and revision sheets.',
      icon: Layers,
      cardClass:
        'bg-gradient-to-br from-[#EA580C] to-[#C2410C] border-[#EA580C] shadow-orange-900/15',
    },
    {
      id: 'teach_back' as AppSection,
      title: 'Teach-Back Mode',
      desc: 'Explain concepts in your own words to uncover gaps immediately.',
      icon: Sparkles,
      cardClass:
        'bg-gradient-to-br from-[#6D28D9] to-[#4C1D95] border-[#7C3AED] shadow-violet-900/15',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 1. Welcome Section & Personalised Greeting (No Badges Counter) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xs">
        <div className="flex items-start gap-4">
          <UserAvatar name={profile.displayName} photoUrl={profile.photoUrl} size="lg" />
          <div>
            <p className="text-xs font-semibold text-[#4B5D2A] dark:text-lime-300 mb-1">
              {profile.educationStage}
              {profile.streamOrCourse ? ` · ${profile.streamOrCourse}` : ''}
              {profile.boardOrSemester ? ` · ${profile.boardOrSemester}` : ''}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2442] dark:text-white text-balance">
              Hey {profile.displayName}, ready to find your learning vibe?
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 max-w-2xl">
              Explanations, quizzes, and topic picks are tailored to your{' '}
              <span className="font-semibold text-[#0F2442] dark:text-white">
                {profile.educationStage}
              </span>{' '}
              focus.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onEditPreferences}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-600 rounded-xl text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D63DC]" />
                Customize Level &amp; Interests
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Handle:{' '}
                <span className="font-mono font-semibold text-[#0D9488] dark:text-teal-300">
                  @{profile.username}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Streak & Daily Goal Metrics (2 metrics, Badges removed) */}
        <div className="grid grid-cols-2 gap-6 sm:min-w-[240px] pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-700 lg:pl-8">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#E86A52]" />
              Streak
            </p>
            <p className="font-display text-2xl font-bold text-[#0F2442] dark:text-white tabular-nums mt-1">
              {profile.streakDays}d
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-[#1D63DC]" />
              Daily Goal
            </p>
            <p className="font-display text-2xl font-bold text-[#1D63DC] dark:text-sky-400 tabular-nums mt-1">
              {goalPct}%
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {profile.dailyProgressMinutes}/{profile.dailyGoalMinutes} min
            </p>
          </div>
        </div>
      </section>

      {/* 2. Quick Access to AI Tools (Top Priority Placement) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
            Quick Access to AI Tools
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Calibrated for {profile.educationStage}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {aiTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                data-testid={`quick-tool-${tool.id}`}
                className={`h-full flex flex-col justify-between text-left border rounded-2xl p-5 text-white shadow-md hover:-translate-y-1 hover:shadow-lg transition-all group cursor-pointer ${tool.cardClass}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="p-2.5 rounded-xl bg-white/20 text-white backdrop-blur-xs">
                    <Icon className="w-5 h-5 text-white" />
                  </span>
                  <ArrowRight className="w-4 h-4 text-white/90 group-hover:translate-x-0.5 group-hover:text-white transition-all" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white mb-1.5">
                    {tool.title}
                  </h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    {tool.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Vibe Together — Learn Together (Placed Below AI Tools) */}
      <section className="bg-gradient-to-br from-[#0F2442] via-[#133362] to-[#0D5F63] text-white rounded-2xl p-6 sm:p-8 shadow-md">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-amber-300 mb-2">
              VIBE TOGETHER · LEARN TOGETHER
            </p>
            <h2 className="font-display text-2xl font-bold mb-2.5 text-balance">
              Study together on live video with a shared whiteboard &amp; AI tutor.
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed mb-5">
              Start a private invite-only room, invite classmates from your friends list, sketch on
              the live whiteboard, or join with a friend&apos;s room code.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinCode.trim()) onJoinRoomByCode(joinCode.trim().toUpperCase());
              }}
              className="flex flex-wrap gap-2.5 mb-3"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter room code (e.g. VIBE-8K4M2P)"
                className="flex-1 min-w-[200px] px-3.5 py-2.5 text-sm rounded-xl bg-white/10 border border-white/25 text-white placeholder:text-slate-300 focus:outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-white text-[#0F2442] text-sm font-semibold rounded-xl hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                Join Study Room
              </button>
            </form>

            <button
              type="button"
              onClick={() => onNavigate('friends')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-200 hover:text-white cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Invite Friends to Study →
            </button>
          </div>

          <div className="lg:col-span-6 bg-white/10 border border-white/15 rounded-xl p-5">
            <p className="text-xs font-semibold text-slate-100 mb-3 flex items-center gap-2">
              <Video className="w-4 h-4 text-teal-300" />
              Create a Study Room
            </p>
            <div className="grid sm:grid-cols-3 gap-2.5 mb-3">
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Room name (e.g. Bio Revision)"
                className="px-3 py-2 text-sm rounded-lg bg-white text-[#0F2442] placeholder:text-slate-400 focus:outline-none"
              />
              <input
                type="text"
                value={roomSubject}
                onChange={(e) => setRoomSubject(e.target.value)}
                placeholder="Subject"
                className="px-3 py-2 text-sm rounded-lg bg-white text-[#0F2442] placeholder:text-slate-400 focus:outline-none"
              />
              <select
                aria-label="Study room duration"
                value={roomDuration}
                onChange={(e) => setRoomDuration(Number(e.target.value))}
                className="px-3 py-2 text-sm rounded-lg bg-white text-[#0F2442] focus:outline-none"
              >
                {roomCapabilities.supportedDurations.map((opt) => (
                  <option key={opt.minutes} value={opt.minutes}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-200">
                Shared Whiteboard · Group AI Tutor · Up to {Math.round(roomCapabilities.maxDurationMinutes / 60)}h sessions
              </span>
              <button
                type="button"
                onClick={() =>
                  onQuickCreateRoom(
                    roomTitle.trim() || `${roomSubject || 'Study'} Vibe Session`,
                    roomSubject.trim() || 'General',
                    roomDuration,
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-[#0F2442] text-xs font-bold rounded-lg hover:bg-amber-400 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Create &amp; Enter Room
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4–7. Recommended Topics, Recent Activities, Learning Goals/Streak, Continue Learning & Sessions */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left 7 cols: 4. Recommended Topics + 7. Continue Learning */}
        <div className="lg:col-span-7 space-y-6">
          {/* 4. Recommended Topics */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#0D9488]" />
                Recommended Topics for You
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notes')}
                className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                Explore all
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recommended.map((rec, i) => (
                <div
                  key={i}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                      {rec.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rec.subject} · {rec.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(rec.suggestedTool, {
                        topic: rec.title,
                        subject: rec.subject,
                      })
                    }
                    className="px-3 py-1.5 text-xs font-semibold text-[#1D63DC] dark:text-sky-300 bg-blue-50 dark:bg-blue-950/60 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 7. Continue Learning */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1D63DC]" />
                Continue Learning
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                My Library
              </button>
            </div>
            {latestItem ? (
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {latestItem.subject} · {latestItem.itemType}
                  </p>
                  <p className="font-semibold text-sm text-[#0F2442] dark:text-white mt-0.5">
                    {latestItem.title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-3.5 py-2 text-xs font-semibold bg-[#0F2442] dark:bg-[#1D63DC] text-white rounded-lg hover:bg-slate-800 dark:hover:bg-[#1752BA] cursor-pointer whitespace-nowrap"
                >
                  Open Note
                </button>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No saved notes yet. Generate notes or remix a PDF to save your first study guide.
              </p>
            )}
          </div>
        </div>

        {/* Right 5 cols: 5. Recent Activities + 6. Learning Goals & Streak + 7. Study Sessions */}
        <div className="lg:col-span-5 space-y-6">
          {/* 5. Recent Activities (No Badges Footer) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white mb-3">
              Recent Activities
            </h2>
            {recentActivities.length > 0 ? (
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {recentActivities.slice(0, 5).map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <span>{act.label}</span>
                    <span className="text-slate-400 tabular-nums shrink-0">{act.time}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your completed notes, quizzes, and live study sessions will appear here.
              </p>
            )}
          </div>

          {/* 6. Learning Goals and Streak */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#E86A52]" />
                Learning Goals &amp; Streak
              </h2>
              <span className="text-xs font-mono font-bold text-[#1D63DC] dark:text-sky-400 tabular-nums">
                {profile.xp} XP
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1.5">
                <span>Daily Study Target</span>
                <span className="font-semibold tabular-nums">
                  {profile.dailyProgressMinutes} / {profile.dailyGoalMinutes} min ({goalPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1D63DC] to-[#0D9488] transition-all"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span>Current streak: {profile.streakDays} days</span>
              <span>Topics completed: {profile.completedTopics}</span>
            </div>
          </div>

          {/* 7. Study Sessions & Friends' Rooms */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0D9488]" />
                Study Sessions &amp; Rooms
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('vibe_together')}
                className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            {rooms.length > 0 ? (
              <div className="space-y-2.5">
                {rooms.slice(0, 3).map((room) => (
                  <div
                    key={room.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                        {room.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {room.subject} · Code {room.roomCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinRoomByCode(room.roomCode)}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#0D9488] text-white rounded-lg hover:bg-teal-700 cursor-pointer whitespace-nowrap"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No active rooms yet. Create one above or invite friends from the Friends tab.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
