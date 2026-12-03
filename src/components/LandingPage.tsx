import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Mic,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { GlobalBrandStrip } from './GlobalBrandStrip';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

type InfoModalType = 'about' | 'privacy' | 'terms' | 'contact' | null;

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onSignIn }) => {
  const [activeRoomTab, setActiveRoomTab] = useState<'call' | 'board' | 'ai'>('call');
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1526] text-[#0F2442] dark:text-slate-100 overflow-x-hidden">
      <GlobalBrandStrip compact />
      {/* Header Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B1526]/95 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-[#1D63DC] rounded-lg"
          >
            <BrandLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-[#1D63DC] dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0D9488] dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#vibe-together"
              className="hover:text-[#0D9488] dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              Vibe Together
            </a>
            <a
              href="#sample-stories"
              className="hover:text-[#E86A52] dark:hover:text-orange-300 transition-colors whitespace-nowrap shrink-0"
            >
              Sample Stories
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex px-4 py-2 text-sm font-semibold text-[#0F2442] dark:text-slate-200 hover:text-[#1D63DC] dark:hover:text-sky-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D63DC] rounded-xl hover:bg-[#1752BA] hover:-translate-y-0.5 shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section with Brand Title Hierarchy + Relocated Dark Navy CTA Block */}
        <section className="relative bg-gradient-to-b from-blue-50/60 via-white to-white dark:from-[#0F1E35] dark:via-[#0B1526] dark:to-[#0B1526] border-b border-slate-100 dark:border-slate-800/80">
          {/* Subtle Decorative Brand Tints */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-24 w-96 h-96 rounded-full bg-teal-100/50 dark:bg-teal-900/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-28 -left-24 w-80 h-80 rounded-full bg-amber-100/50 dark:bg-amber-900/15 blur-3xl"
          />

          <div className="relative max-w-7xl mx-auto px-6 pt-10 pb-16 lg:pt-14 lg:pb-20">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800/60 text-xs font-semibold text-[#4B5D2A] dark:text-amber-300 w-fit mb-4">
                  <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Study smarter · Learn together · Enjoy the vibe</span>
                </div>

                {/* 1. Largest Dominant Title */}
                <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight text-[#0F2442] dark:text-white leading-[1.02] mb-3">
                  study<span className="text-[#1D63DC] dark:text-sky-400">X</span>vibe
                </h1>

                {/* 2. Smaller Tagline Heading */}
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2442]/90 dark:text-slate-100 leading-snug text-balance mb-3">
                  Learning hits different when you find your vibe.
                </h2>

                {/* 3. Smaller Supporting Description */}
                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mb-7">
                  Your personal AI learning space to explore concepts, create notes, challenge
                  yourself and study together with friends.
                </p>

                {/* Relocated Top Dark Navy CTA Block (Preserved visual format) */}
                <div className="bg-[#0F2442] dark:bg-[#112645] text-white rounded-2xl p-6 sm:p-7 shadow-md border border-[#1E3A63] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 mb-6">
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold mb-1.5 text-white">
                      Ready to find your study vibe?
                    </h3>
                    <p className="text-slate-300 text-sm leading-relaxed max-w-xl">
                      Set up your education profile in under a minute and start creating notes,
                      quizzes, and live study rooms.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="px-6 py-3.5 bg-[#F59E0B] text-[#0F2442] font-bold text-sm rounded-xl hover:bg-amber-400 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  >
                    Get Started Free
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href="#features"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 text-[#0F2442] dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-semibold text-sm rounded-xl hover:border-[#1D63DC] hover:text-[#1D63DC] dark:hover:text-sky-400 transition-colors whitespace-nowrap"
                  >
                    Explore Features
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-sm font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline underline-offset-4 px-2 py-2 cursor-pointer whitespace-nowrap"
                  >
                    Already have an account? Sign in
                  </button>
                </div>

                <div className="mt-7 pt-5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#1D63DC]" />
                    School Classes 1–12
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#0D9488]" />
                    Undergraduate &amp; Postgraduate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#E86A52]" />
                    Graduates &amp; Professionals
                  </span>
                </div>
              </div>

              {/* Hero Illustration Visual */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden border-2 border-blue-100 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shadow-lg">
                  <img
                    src="/src/assets/images/hero_learning_space_1796310041775.jpg"
                    alt="Students and learners collaborating in a bright study space"
                    referrerPolicy="no-referrer"
                    className="w-full h-[360px] sm:h-[440px] lg:h-[500px] object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#0F2442]/92 via-[#0F2442]/55 to-transparent text-white">
                    <div className="flex flex-wrap gap-2 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#1D63DC] text-white">
                        AI Notes
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#0D9488] text-white">
                        Live Rooms
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#E86A52] text-white">
                        Teach-Back
                      </span>
                    </div>
                    <p className="font-display text-lg font-semibold leading-snug">
                      One calm workspace that turns notes into quizzes, flashcards, and live group
                      sessions.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Vibe Together Preview */}
        <section
          id="vibe-together"
          className="bg-teal-50/45 dark:bg-[#0E1A2F] border-b border-teal-100/80 dark:border-slate-800 py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
                <p className="text-sm font-semibold text-[#0D9488] dark:text-teal-300 mb-2">
                  Vibe Together
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F2442] dark:text-white text-balance mb-4">
                  A live study room built for actual learning, not just video tiles.
                </h2>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                  Start a private study room, invite friends with a code, share your screen or PDFs,
                  sketch on a real-time whiteboard, and ask the AI tutor together without switching
                  tabs.
                </p>

                <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-teal-100 dark:border-slate-700 rounded-xl w-fit mb-6">
                  <button
                    type="button"
                    onClick={() => setActiveRoomTab('call')}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      activeRoomTab === 'call'
                        ? 'bg-[#0D9488] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                    }`}
                  >
                    Live Video &amp; Audio
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoomTab('board')}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      activeRoomTab === 'board'
                        ? 'bg-[#0D9488] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                    }`}
                  >
                    Shared Whiteboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoomTab('ai')}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      activeRoomTab === 'ai'
                        ? 'bg-[#0D9488] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                    }`}
                  >
                    In-Room AI &amp; Recap
                  </button>
                </div>

                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  {activeRoomTab === 'call' && (
                    <>
                      <p className="leading-relaxed">
                        Connect with WebRTC video, clear audio, camera &amp; mic device selection,
                        and one-click screen sharing inside invite-only rooms.
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Private by default · Owner lock &amp; remove controls · Safe for school
                        learners
                      </p>
                    </>
                  )}
                  {activeRoomTab === 'board' && (
                    <>
                      <p className="leading-relaxed">
                        Draw diagrams, add shapes, type formulas, and erase together in real time
                        while every change stays synced across participants.
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Instant stroke sync · Shapes &amp; labels · Exportable snapshots
                      </p>
                    </>
                  )}
                  {activeRoomTab === 'ai' && (
                    <>
                      <p className="leading-relaxed">
                        Generate group notes, test the room with a shared quiz, and wrap up with an
                        automatic Vibe Session Recap saved right to My Library.
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Topics covered · Shared materials · Suggested revision tasks
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-teal-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-md">
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-sm font-semibold text-[#0F2442] dark:text-white">
                      <Video className="w-4 h-4 text-[#0D9488]" />
                      <span>Organic Chemistry Sprint · Room VIBE-842K</span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Private · 45 min
                    </span>
                  </div>
                  <div className="aspect-video bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                    <img
                      src="/src/assets/images/vibe_room_preview_1796310042973.jpg"
                      alt="Vibe Together live study room workspace preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-5 py-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-medium">
                      Shared PDFs &amp; Notes · Real-Time Whiteboard · Group AI Tutor
                    </span>
                    <button
                      type="button"
                      onClick={onGetStarted}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white bg-[#0D9488] rounded-xl hover:bg-teal-700 hover:-translate-y-0.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                    >
                      Launch a room →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-semibold text-[#1D63DC] dark:text-sky-400 mb-2">
              How studyXvibe works
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F2442] dark:text-white text-balance">
              Built around how people actually understand and remember.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-amber-50/45 dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 rounded-2xl p-7 hover:-translate-y-1 hover:shadow-md transition-all">
              <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#4B5D2A] text-white mb-4">
                01
              </span>
              <h3 className="font-display text-xl font-bold text-[#0F2442] dark:text-white mb-2.5">
                Pick your education level
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                From Classes 1–5 to university degrees and working professionals, studyXvibe adapts
                vocabulary, examples, and challenge difficulty to you.
              </p>
            </div>

            <div className="bg-blue-50/50 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-800 rounded-2xl p-7 hover:-translate-y-1 hover:shadow-md transition-all">
              <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#1D63DC] text-white mb-4">
                02
              </span>
              <h3 className="font-display text-xl font-bold text-[#0F2442] dark:text-white mb-2.5">
                Turn any material into active practice
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Upload a PDF or enter a topic to create structured notes, flashcards, viva prep,
                quizzes, or teach the concept back in your own words.
              </p>
            </div>

            <div className="bg-teal-50/50 dark:bg-slate-900 border border-teal-200/70 dark:border-slate-800 rounded-2xl p-7 hover:-translate-y-1 hover:shadow-md transition-all">
              <span className="inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0D9488] text-white mb-4">
                03
              </span>
              <h3 className="font-display text-xl font-bold text-[#0F2442] dark:text-white mb-2.5">
                Study together &amp; keep your library
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Invite friends into Vibe Together calls, challenge each other, earn effort-based
                streaks, and download notes anytime as PDF, DOCX, or TXT.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Highlights */}
        <section
          id="features"
          className="bg-slate-50/80 dark:bg-[#0E1A2F] border-y border-slate-200/80 dark:border-slate-800 py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-semibold text-[#4B5D2A] dark:text-lime-300 mb-2">
                AI Learning Studio
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F2442] dark:text-white text-balance">
                Six focused tools designed to replace ten scattered tabs.
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="border border-blue-200/80 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-900 hover:shadow-md transition-all lg:col-span-2">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#1D63DC] dark:text-sky-400">
                    <Layers className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                    Study Remix — One upload, seven formats
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                  Drop a lecture PDF or chapter notes once and turn it into structured notes,
                  flip-ready flashcards, MCQs, a one-page revision sheet, important exam questions,
                  quick summaries, and deep concept breakdowns—all linked to your source.
                </p>
                <p className="text-xs font-medium text-[#1D63DC] dark:text-sky-400">
                  Structured Notes · Flashcards · MCQs · Revision Sheet · Key Questions
                </p>
              </div>

              <div className="border border-orange-200/80 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-900 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-[#E86A52]">
                    <Sparkles className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                    Teach-Back Mode
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Explain a topic in your own words. Our AI identifies what you nailed, spots
                  missing pieces, and suggests exact concepts to revisit.
                </p>
              </div>

              <div className="border border-teal-200/80 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-900 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0D9488]">
                    <FileText className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                    Smart Notes Generator
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Short, detailed, exam-oriented, or last-minute revision sheets with definitions,
                  examples, and instant PDF/DOCX/TXT downloads.
                </p>
              </div>

              <div className="border border-blue-200/80 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-900 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#1D63DC]">
                    <MessageSquare className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                    Ask AI Tutor
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Switch between simple, detailed, example-based, story-based, or exam-oriented
                  explanations with session memory.
                </p>
              </div>

              <div className="border border-lime-200/90 dark:border-slate-700 rounded-2xl p-6 bg-white dark:bg-slate-900 hover:shadow-md transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <span className="p-2.5 rounded-xl bg-lime-50 dark:bg-lime-950/40 text-[#4B5D2A] dark:text-lime-300">
                    <CheckCircle2 className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                    Smart Quiz &amp; Viva Prep
                  </h3>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Practise MCQs, True/False, fill-in-the-blanks, short answers, and conversational
                  mock viva rounds with personalized feedback.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits of Learning Together & Sample Stories */}
        <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#0D9488] dark:text-teal-300 mb-2">
                Social Learning
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F2442] dark:text-white text-balance mb-4">
                Why studying together keeps momentum alive.
              </h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
                Studying solo makes it easy to stall on one confusing paragraph. When friends share
                the same whiteboard, quiz each other gently, and build consistent daily streaks,
                showing up feels natural rather than draining.
              </p>
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 bg-blue-50/50 dark:bg-slate-900 border border-blue-200/70 dark:border-slate-800 rounded-xl">
                  <Users className="w-4 h-4 text-[#1D63DC] mb-2" />
                  <p className="font-semibold text-[#0F2442] dark:text-white mb-1">
                    Controlled Friends Circle
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    Connect securely by username or email without public chats or exposed details.
                  </p>
                </div>
                <div className="p-4 bg-amber-50/50 dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 rounded-xl">
                  <Mic className="w-4 h-4 text-[#4B5D2A] dark:text-amber-300 mb-2" />
                  <p className="font-semibold text-[#0F2442] dark:text-white mb-1">
                    Encouraging Challenges
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    Reward consistency, effort, and improvement rather than stressful public
                    rankings.
                  </p>
                </div>
              </div>
            </div>

            {/* Clearly Labelled Sample Stories */}
            <div id="sample-stories" className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                  How different learners use studyXvibe
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Sample learner scenarios
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start gap-4 hover:border-[#1D63DC]/50 transition-colors">
                <img
                  src="/src/assets/images/avatar_student_two_1796310041487.jpg"
                  alt="Sample learner portrait — Rohan, Class 11 Science"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                    Rohan Verma · Class 11 Science (Sample Scenario)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                    Uploads physics notes into Study Remix before tests, uses Teach-Back Mode to
                    spot weak derivations, and downloads last-minute sheets to revise offline.
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start gap-4 hover:border-[#0D9488]/50 transition-colors">
                <img
                  src="/src/assets/images/avatar_student_one_1796310041782.jpg"
                  alt="Sample learner portrait — Ananya, Undergraduate"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                    Ananya Nair · B.Tech Computer Science (Sample Scenario)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                    Hosts 45-minute Vibe Together rooms with lab partners, sketches tree diagrams
                    on the shared whiteboard, and exports the AI session recap to My Library.
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-start gap-4 hover:border-[#E86A52]/50 transition-colors">
                <img
                  src="/src/assets/images/avatar_student_three_1796310044036.jpg"
                  alt="Sample learner portrait — Maya, Working Professional"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                    Maya Brooks · Product Analyst (Sample Scenario)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                    Uses Ask AI in example-based mode and Viva Prep to practise technical interviews
                    with structured feedback on clarity.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1526]">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Study smarter. Learn together.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
            >
              About
            </button>
            <a href="#features" className="hover:text-[#0F2442] dark:hover:text-white">
              Features
            </a>
            <button
              type="button"
              onClick={() => setInfoModal('privacy')}
              className="hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('terms')}
              className="hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('contact')}
              className="hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>

      {/* Informational Footer Modals */}
      {infoModal && (
        <div className="fixed inset-0 z-50 bg-[#0F2442]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1D63DC]" />
                <h3 className="font-display text-lg font-bold text-[#0F2442] dark:text-white capitalize">
                  {infoModal}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setInfoModal(null);
                  setContactSubmitted(false);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'about' && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                studyXvibe brings together level-adaptive AI learning tools and private real-time
                study rooms so school students, university learners, and working professionals can
                understand deeply and collaborate smoothly in one place.
              </p>
            )}
            {infoModal === 'privacy' && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Your email and personal study library remain isolated to your authenticated account.
                Study rooms are private by default, minor learners get automatic safety defaults
                without public leaderboards, and AI requests are processed securely server-side.
              </p>
            )}
            {infoModal === 'terms' && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Use studyXvibe responsibly for genuine learning, collaboration, and academic growth.
                Respect fellow learners inside Vibe Together rooms and never share unauthorized
                copyrighted material publicly.
              </p>
            )}
            {infoModal === 'contact' && (
              <div>
                {contactSubmitted ? (
                  <p className="text-sm text-[#0D9488] font-medium">
                    Thanks for reaching out! We received your note for the studyXvibe team.
                  </p>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setContactSubmitted(true);
                    }}
                    className="space-y-3"
                  >
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Questions, feedback, or school partnership inquiries? Send us a message.
                    </p>
                    <input
                      type="email"
                      required
                      placeholder="Your email address"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl focus:outline-none focus:border-[#1D63DC]"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="How can we help?"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl focus:outline-none focus:border-[#1D63DC]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] cursor-pointer"
                    >
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
