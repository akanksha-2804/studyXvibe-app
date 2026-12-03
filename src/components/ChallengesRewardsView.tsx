import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, Play, ShieldCheck, Swords } from 'lucide-react';
import type { LearnerProfile, StudyChallenge } from '../types/study';
import { BADGE_CATALOG } from '../utils/learningLogic';

interface ChallengesRewardsViewProps {
  mode: 'challenges' | 'rewards';
  profile: LearnerProfile;
  challenges: StudyChallenge[];
  onStartDailyQuiz: (subject: string, topic: string) => void;
  onCompleteTimedTask: (minutes: number) => void;
}

export const ChallengesRewardsView: React.FC<ChallengesRewardsViewProps> = ({
  mode,
  profile,
  challenges,
  onStartDailyQuiz,
  onCompleteTimedTask,
}) => {
  const [sprintSeconds, setSprintSeconds] = useState(600);
  const [sprintActive, setSprintActive] = useState(false);
  const [sprintTopic, setSprintTopic] = useState(profile.subjects[0] || 'Core Revision');
  const [sprintCompleted, setSprintCompleted] = useState(false);
  const [showOptionalLeaderboard, setShowOptionalLeaderboard] = useState(false);

  useEffect(() => {
    if (!sprintActive) return;
    const timer = window.setInterval(() => {
      setSprintSeconds((prev) => {
        if (prev <= 1) {
          setSprintActive(false);
          setSprintCompleted(true);
          onCompleteTimedTask(10);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sprintActive, onCompleteTimedTask]);

  const mins = Math.floor(sprintSeconds / 60);
  const secs = sprintSeconds % 60;
  const dailySubject = profile.subjects[0] || 'General Knowledge';

  if (mode === 'rewards') {
    const goalPct = Math.min(
      100,
      Math.round((profile.dailyProgressMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100),
    );
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Vibe Rewards &amp; Progress
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Consistency, effort, and improvement earn milestones—not only perfect test scores.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#E11D48] rounded-2xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#E11D48]" /> Learning Streak
            </p>
            <p className="font-display text-3xl font-bold text-[#0F2442] dark:text-white tabular-nums mt-2">
              {profile.streakDays} days
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#1D63DC] rounded-2xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Daily Goal Progress</p>
            <p className="font-display text-3xl font-bold text-[#1D63DC] dark:text-sky-400 tabular-nums mt-2">
              {goalPct}%
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {profile.dailyProgressMinutes} of {profile.dailyGoalMinutes} min
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#0D9488] rounded-2xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Topics Practised</p>
            <p className="font-display text-3xl font-bold text-[#0D9488] dark:text-teal-400 tabular-nums mt-2">
              {profile.completedTopics}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#4B5D2A] rounded-2xl p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Effort Points (XP)</p>
            <p className="font-display text-3xl font-bold text-[#4B5D2A] dark:text-lime-400 tabular-nums mt-2">
              {profile.xp}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-[#F59E0B]" />
            Achievement Badges
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(BADGE_CATALOG).map(([badgeId, badge]) => {
              const earned = profile.badges.includes(badgeId);
              return (
                <div
                  key={badgeId}
                  className={`p-4 rounded-xl border ${
                    earned
                      ? 'border-[#0D9488] bg-teal-50/40 dark:bg-teal-950/30 dark:border-teal-700'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                      {badge.title}
                    </p>
                    <span
                      className={`text-[11px] font-semibold ${
                        earned ? 'text-[#0D9488] dark:text-teal-400' : 'text-slate-400'
                      }`}
                    >
                      {earned ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {badge.description}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                    Goal: {badge.criterion}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
          Vibe Challenges
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Build steady study momentum with daily quizzes, timed revision sprints, and friendly
          peer challenges.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Daily Challenge */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#1D63DC] rounded-2xl p-6 space-y-4">
          <p className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400">
            Daily Subject Challenge
          </p>
          <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
            5-Question {dailySubject} Check-In
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Practise a quick mixed quiz adapted to {profile.educationStage} to earn +40 XP and keep
            your streak active.
          </p>
          <button
            type="button"
            onClick={() =>
              onStartDailyQuiz(dailySubject, `Core Concepts in ${dailySubject}`)
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Launch Daily Quiz
          </button>
        </div>

        {/* Timed Revision Task */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#0D9488] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0D9488] dark:text-teal-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Timed Revision Task
            </p>
            <span className="font-mono text-2xl font-bold text-[#0F2442] dark:text-white tabular-nums">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
          </div>
          <input
            type="text"
            value={sprintTopic}
            onChange={(e) => setSprintTopic(e.target.value)}
            placeholder="What are you revising for 10 minutes?"
            className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSprintCompleted(false);
                setSprintActive((a) => !a);
              }}
              className="px-4 py-2 bg-[#0F2442] dark:bg-[#1D63DC] text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-[#1752BA] cursor-pointer"
            >
              {sprintActive ? 'Pause Timer' : 'Start 10-Min Sprint'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSprintActive(false);
                setSprintCompleted(true);
                onCompleteTimedTask(10);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-xl text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0D9488]" />
              Mark Task Done (+10 min)
            </button>
          </div>
          {sprintCompleted && (
            <p className="text-xs text-[#0D9488] dark:text-teal-400 font-medium">
              Revision sprint logged toward your daily learning goal.
            </p>
          )}
        </div>
      </div>

      {/* Friend Challenges & Safety-First Leaderboard */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white mb-3 flex items-center gap-2">
            <Swords className="w-4 h-4 text-[#F59E0B]" />
            Your Quiz Challenges
          </h2>
          {challenges.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Complete any Smart Quiz and click &ldquo;Challenge Friends&rdquo; to publish a
              score-to-beat here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F2442] dark:text-white">{ch.topic}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ch.subject} · {ch.totalQuestions} questions
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-[#1D63DC] dark:text-sky-400 tabular-nums">
                      {ch.creatorScore}%
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                      {ch.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
              Circle Standings
            </h2>
            {!profile.isMinorSafeMode && (
              <button
                type="button"
                onClick={() => setShowOptionalLeaderboard((v) => !v)}
                className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {showOptionalLeaderboard ? 'Hide' : 'Show Optional View'}
              </button>
            )}
          </div>

          {profile.isMinorSafeMode ? (
            <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-teal-400 shrink-0 mt-0.5" />
              <span>
                Public rankings are disabled for school learners so practice stays encouraging and
                stress-free. Focus on your personal streak and daily minutes!
              </span>
            </div>
          ) : showOptionalLeaderboard ? (
            <div className="space-y-2 text-sm">
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="font-semibold text-[#0F2442] dark:text-white">
                  {profile.displayName} (You)
                </span>
                <span className="font-mono font-bold text-[#1D63DC] dark:text-sky-400 tabular-nums">
                  {profile.xp} XP · {profile.streakDays}d streak
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Only connected friends who opt in appear here.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Leaderboard comparison is optional and hidden by default. Toggle it anytime if you
              enjoy friendly XP tracking.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
