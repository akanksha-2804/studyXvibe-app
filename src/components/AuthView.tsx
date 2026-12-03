import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
  User,
  Users,
  Video,
} from 'lucide-react';
import { auth, googleProvider } from '../services/firebaseClient';
import { isValidUsername, normalizeUsername } from '../utils/learningLogic';
import { BrandLogo } from './BrandLogo';
import { GlobalBrandStrip } from './GlobalBrandStrip';

interface AuthViewProps {
  initialMode?: 'login' | 'signup';
  onBack: () => void;
  onAuthNotice?: (message: string) => void;
}

export const PENDING_USERNAME_KEY = 'studyxvibe_pending_username';

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  onBack,
  onAuthNotice,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleFullNameChange = (val: string) => {
    setFullName(val);
    if (!usernameEdited) {
      setUsername(normalizeUsername(val));
    }
  };

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'The email or password you entered does not match our records.';
    }
    if (code === 'auth/user-not-found') {
      return 'No account was found with that email address.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). You can enable it there or use Google Sign-In below right away.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed before finishing.';
    }
    return err instanceof Error ? err.message : 'Authentication could not be completed.';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        onAuthNotice?.(
          'Please check your inbox and verify your email address to enable cloud sync across sessions.',
        );
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanUsername = normalizeUsername(username);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidUsername(cleanUsername)) {
      setError(
        'Username must be 3–24 characters using only lowercase letters, numbers, or underscores.',
      );
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    try {
      window.localStorage.setItem(PENDING_USERNAME_KEY, cleanUsername);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: fullName.trim() });
      await sendEmailVerification(cred.user);
      onAuthNotice?.(
        `Verification link sent to ${email.trim()}. Verify your email to sync your library and study rooms.`,
      );
    } catch (err) {
      window.localStorage.removeItem(PENDING_USERNAME_KEY);
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!email.trim()) {
      setError('Enter the email address associated with your account.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMessage(`Password reset instructions sent to ${email.trim()}.`);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    const cleanUsername = normalizeUsername(username);
    if (mode === 'signup' && isValidUsername(cleanUsername)) {
      window.localStorage.setItem(PENDING_USERNAME_KEY, cleanUsername);
    }
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50/70 via-white to-teal-50/70 dark:from-[#0B1526] dark:via-[#0F1E35] dark:to-[#0B1526] relative overflow-hidden flex flex-col justify-between">
      <GlobalBrandStrip
        compact
        onLogoClick={onBack}
        rightSlot={
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F2442]/85 text-white text-xs font-semibold hover:bg-[#0F2442] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to home
          </button>
        }
      />

      {/* Colourful Decorative Background Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#1D63DC]/10 dark:bg-[#1D63DC]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-[#0D9488]/12 dark:bg-[#0D9488]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#F59E0B]/12 dark:bg-[#F59E0B]/10 blur-3xl"
      />

      <div className="px-4 sm:px-6 py-4 flex-1 flex flex-col justify-center">

      <div className="relative max-w-5xl w-full mx-auto my-6 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 rounded-3xl shadow-xl overflow-hidden grid lg:grid-cols-12">
        {/* Left Colourful Welcome Showcase */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F2442] via-[#133362] to-[#0D5F63] text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-[#F59E0B]/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-36 h-36 rounded-full bg-[#E86A52]/20 blur-2xl"
          />

          <div className="relative">
            <div className="inline-flex items-center gap-2.5 bg-white/95 px-3.5 py-2 rounded-2xl shadow-sm mb-6">
              <BrandLogo size="sm" />
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight mb-3">
              {mode === 'signup'
                ? 'Join a calmer, smarter way to study.'
                : 'Your study vibe is waiting.'}
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed mb-6">
              Turn textbooks into crisp notes, practise quizzes &amp; viva prep, and jump into
              live collaborative study rooms with friends.
            </p>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/10">
                <span className="p-1.5 rounded-lg bg-[#F59E0B] text-[#0F2442]">
                  <Sparkles className="w-4 h-4" />
                </span>
                <span>Level-adaptive notes, quizzes, remix packs &amp; teach-back coaching</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/10">
                <span className="p-1.5 rounded-lg bg-[#0D9488] text-white">
                  <Video className="w-4 h-4" />
                </span>
                <span>Private Vibe Together video rooms with live whiteboard</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/10 border border-white/10">
                <span className="p-1.5 rounded-lg bg-[#E86A52] text-white">
                  <Users className="w-4 h-4" />
                </span>
                <span>Find classmates safely by email address or @username</span>
              </div>
            </div>
          </div>

          <div className="relative mt-8 pt-5 border-t border-white/15 flex items-center gap-3 text-xs text-slate-200">
            <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Study smarter. Learn together. Enjoy the vibe.</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-9">
          <div className="mb-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D9488] mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              <span>studyXvibe Account</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2442] dark:text-white">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'signup'
                ? 'Create your account'
                : 'Reset your password'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {mode === 'login'
                ? 'Sign in to access your notes, library, and live study rooms.'
                : mode === 'signup'
                ? 'Set up your name, unique @username, and credentials in seconds.'
                : 'We will email you a secure link to reset your password.'}
            </p>
          </div>

          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-[#0F2442] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfoMessage(null);
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-[#0F2442] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 leading-relaxed"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-4 p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200 leading-relaxed"
            >
              {infoMessage}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setInfoMessage(null);
                    }}
                    className="text-xs font-medium text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      id="signup-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => handleFullNameChange(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-username"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-[#0D9488] absolute left-3.5 top-3" />
                    <input
                      id="signup-username"
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsernameEdited(true);
                        setUsername(normalizeUsername(e.target.value));
                      }}
                      placeholder="aarav_sharma"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#0D9488]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 chars"
                      className="w-full pl-10 pr-9 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Confirm password
                  </label>
                  <input
                    id="signup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#1D63DC]"
                />
                <span>I agree to studyXvibe&apos;s Terms of Service and Privacy Policy.</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                className="w-full text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {mode !== 'forgot' && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                <span>or</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-white text-sm font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {mode === 'signup' ? 'Continue with Google' : 'Sign in with Google'}
              </button>

              <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
                {mode === 'login' ? (
                  <>
                    New to studyXvibe?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setError(null);
                      }}
                      className="font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                      className="font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="relative text-center text-xs text-slate-500 dark:text-slate-400 pb-4">
        Protected with Firebase Authentication · Private by default
      </div>
      </div>
    </div>
  );
};
