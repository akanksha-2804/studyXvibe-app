import React from 'react';
import {
  CheckCircle2,
  Edit3,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
  Trash2,
} from 'lucide-react';
import type { LearnerProfile, ThemeMode } from '../types/study';
import { UserAvatar } from './UserAvatar';

interface SettingsViewProps {
  profile: LearnerProfile;
  themeMode: ThemeMode;
  isPreviewMode: boolean;
  onChangeTheme: (mode: ThemeMode) => void;
  onOpenEditProfile: () => void;
  onOpenEditLevel: () => void;
  onSignOut: () => void;
  onOpenDeleteAccount: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  themeMode,
  isPreviewMode,
  onChangeTheme,
  onOpenEditProfile,
  onOpenEditLevel,
  onSignOut,
  onOpenDeleteAccount,
}) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Personalize your theme, profile identity, and learning preferences.
        </p>
      </div>

      {/* Appearance: Light Mode & Dark Mode */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#E11D48] via-[#F59E0B] to-[#EC4899]" />
        <div className="p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
            Appearance
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose how studyXvibe looks across your dashboard, study tools, and rooms. Your choice
            is saved automatically.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {/* Light Mode Option */}
          <button
            type="button"
            aria-pressed={themeMode === 'light'}
            onClick={() => onChangeTheme('light')}
            className={`text-left rounded-2xl border-2 p-4 transition-all cursor-pointer ${
              themeMode === 'light'
                ? 'border-[#1D63DC] bg-blue-50/40 dark:bg-blue-950/30 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {/* Light Visual Preview */}
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="h-2.5 w-16 rounded bg-[#0F2442]" />
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#1D63DC]" />
                  <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="h-6 rounded bg-white border border-slate-200" />
                <div className="h-6 rounded bg-white border border-slate-200" />
                <div className="h-6 rounded bg-[#1D63DC]" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#F59E0B]" />
                <span className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                  Light Mode
                </span>
              </div>
              {themeMode === 'light' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D63DC] dark:text-sky-400">
                  <CheckCircle2 className="w-4 h-4" />
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Crisp white surfaces with deep navy contrast for bright environments.
            </p>
          </button>

          {/* Dark Mode Option */}
          <button
            type="button"
            aria-pressed={themeMode === 'dark'}
            onClick={() => onChangeTheme('dark')}
            className={`text-left rounded-2xl border-2 p-4 transition-all cursor-pointer ${
              themeMode === 'dark'
                ? 'border-[#0D9488] bg-teal-50/30 dark:bg-teal-950/30 shadow-xs'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {/* Dark Visual Preview */}
            <div className="rounded-xl border border-slate-700 bg-[#0B1526] p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="h-2.5 w-16 rounded bg-slate-100" />
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-sky-400" />
                  <span className="w-2 h-2 rounded-full bg-teal-400" />
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div className="h-6 rounded bg-slate-800 border border-slate-700" />
                <div className="h-6 rounded bg-slate-800 border border-slate-700" />
                <div className="h-6 rounded bg-[#0D9488]" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-[#0D9488] dark:text-teal-300" />
                <span className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                  Dark Mode
                </span>
              </div>
              {themeMode === 'dark' && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] dark:text-teal-300">
                  <CheckCircle2 className="w-4 h-4" />
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Deep navy surfaces designed for comfortable evening and late-night study sessions.
            </p>
          </button>
        </div>
        </div>
      </section>

      {/* Profile & Learning Preferences */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
          Profile &amp; Learning Preferences
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3.5">
            <UserAvatar name={profile.displayName} photoUrl={profile.photoUrl} size="lg" />
            <div>
              <p className="font-display font-bold text-base text-[#0F2442] dark:text-white">
                {profile.displayName}
              </p>
              <p className="text-xs font-mono text-[#0D9488] dark:text-teal-300">
                @{profile.username}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {profile.educationStage}
                {profile.subjects.length > 0 ? ` · ${profile.subjects.join(', ')}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1D63DC] text-white rounded-xl hover:bg-[#1752BA] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Profile
            </button>
            <button
              type="button"
              onClick={onOpenEditLevel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-600 text-[#0F2442] dark:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Education &amp; Subjects
            </button>
          </div>
        </div>
      </section>

      {/* Account Session & Permanent Deletion */}
      {!isPreviewMode && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
            Account Controls
          </h2>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-200 dark:border-slate-600 rounded-xl text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>

            <button
              type="button"
              onClick={onOpenDeleteAccount}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-red-200 dark:border-red-800/80 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 rounded-xl hover:bg-red-100 dark:hover:bg-red-950/60 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account Permanently
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
