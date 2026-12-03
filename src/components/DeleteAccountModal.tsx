import React, { useState } from 'react';
import { AlertTriangle, Lock, X } from 'lucide-react';

interface DeleteAccountModalProps {
  userEmail: string;
  isGoogleAccount: boolean;
  onConfirmDelete: (password?: string, useGoogleReauth?: boolean) => Promise<void>;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  userEmail,
  isGoogleAccount,
  onConfirmDelete,
  onClose,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [needsReauth, setNeedsReauth] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async (useGoogle = false) => {
    setError(null);
    if (confirmText.trim().toUpperCase() !== 'DELETE') {
      setError('Please type DELETE to confirm permanent account removal.');
      return;
    }
    setDeleting(true);
    try {
      await onConfirmDelete(password || undefined, useGoogle);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        setNeedsReauth(true);
        setError(
          isGoogleAccount
            ? 'For your security, please re-verify with Google before permanently deleting your account.'
            : 'For your security, please enter your current password to confirm account deletion.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Unable to delete account right now.');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F2442]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-2xl max-w-md w-full p-6 shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <AlertTriangle className="w-5 h-5" />
            <h2 id="delete-account-title" className="font-display text-lg font-bold">
              Delete Account Permanently
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Delete Account Modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
          This action is <strong>permanent and cannot be undone</strong>. Deleting{' '}
          <span className="font-semibold text-[#0F2442] dark:text-white">
            {userEmail || 'your account'}
          </span>{' '}
          will erase your profile, saved My Library materials, friend connections, challenges, and
          owned Vibe Together rooms.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200"
          >
            {error}
          </div>
        )}

        <div className="space-y-3 mb-5">
          <div>
            <label
              htmlFor="confirm-delete-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
            >
              Type <span className="font-mono text-red-600 dark:text-red-400">DELETE</span> to
              confirm
            </label>
            <input
              id="confirm-delete-input"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-red-500"
            />
          </div>

          {needsReauth && !isGoogleAccount && (
            <div>
              <label
                htmlFor="reauth-password-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
              >
                Current Password (required for security)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  id="reauth-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>

          {needsReauth && isGoogleAccount ? (
            <button
              type="button"
              disabled={deleting}
              onClick={() => handleDelete(true)}
              className="px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-xl hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Verifying & Deleting...' : 'Re-verify with Google & Delete'}
            </button>
          ) : (
            <button
              type="button"
              disabled={deleting}
              onClick={() => handleDelete(false)}
              className="px-4 py-2 bg-red-600 text-white text-xs font-semibold rounded-xl hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Deleting Account...' : 'Confirm Permanent Delete'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
