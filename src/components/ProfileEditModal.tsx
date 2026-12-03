import React, { useState } from 'react';
import { AtSign, Camera, SlidersHorizontal, Trash2, User, X } from 'lucide-react';
import type { LearnerProfile } from '../types/study';
import { processAvatarFile } from '../services/studyApi';
import { isValidUsername, normalizeUsername } from '../utils/learningLogic';
import { UserAvatar } from './UserAvatar';

interface ProfileEditModalProps {
  profile: LearnerProfile;
  onCheckUsername: (username: string) => Promise<{ available: boolean; normalized: string }>;
  onSaveProfile: (patch: {
    displayName: string;
    username: string;
    photoUrl?: string;
  }) => Promise<void>;
  onOpenLearningPreferences: () => void;
  onClose: () => void;
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  profile,
  onCheckUsername,
  onSaveProfile,
  onOpenLearningPreferences,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.photoUrl);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessingPhoto(true);
    try {
      const processed = await processAvatarFile(file);
      setPhotoUrl(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = displayName.trim();
    const cleanUsername = normalizeUsername(username);

    if (!cleanName) {
      setError('Full name cannot be empty.');
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setError('Username must be 3–24 lowercase letters, numbers, or underscores.');
      return;
    }

    setSaving(true);
    try {
      if (cleanUsername !== profile.username) {
        const availability = await onCheckUsername(cleanUsername);
        if (!availability.available) {
          setError(`@${cleanUsername} is already in use. Please choose another username.`);
          setSaving(false);
          return;
        }
      }
      await onSaveProfile({
        displayName: cleanName,
        username: cleanUsername,
        photoUrl,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F2442]/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-md w-full overflow-hidden shadow-xl"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#E11D48] via-[#F59E0B] to-[#EC4899]" />
        <div className="p-6">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="edit-profile-title"
            className="font-display text-lg font-bold text-[#0F2442] dark:text-white"
          >
            Edit Profile
          </h2>
          <button
            type="button"
            aria-label="Close Edit Profile"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Avatar Upload & Preview */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <UserAvatar name={displayName || profile.displayName} photoUrl={photoUrl} size="xl" />
            <div className="flex-1 space-y-2">
              <p className="text-xs font-semibold text-[#0F2442] dark:text-white">
                Profile Picture
              </p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1D63DC] text-white text-xs font-semibold rounded-lg hover:bg-[#1752BA] cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{processingPhoto ? 'Processing...' : photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoChange}
                    disabled={processingPhoto}
                    className="sr-only"
                  />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl(undefined)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-600 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                PNG, JPG, or WebP · automatically cropped &amp; optimized
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-profile-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Full name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                id="edit-profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-profile-username"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-[#0D9488] absolute left-3.5 top-2.5" />
              <input
                id="edit-profile-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                maxLength={24}
                className="w-full pl-10 pr-3.5 py-2 text-sm font-mono border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              Friends can search for you by @{username || 'username'} or your email.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLearningPreferences();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D63DC]" />
            Update Education Level &amp; Subjects
          </button>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || processingPhoto}
              className="px-5 py-2 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};
