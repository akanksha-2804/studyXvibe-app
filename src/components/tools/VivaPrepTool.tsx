import React, { useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  LearnerProfile,
  LibraryItem,
  VivaEvaluation,
  VivaQuestionItem,
} from '../../types/study';
import { studyApi } from '../../services/studyApi';

interface VivaPrepToolProps {
  profile: LearnerProfile;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onProgress: (type: 'viva') => void;
}

export const VivaPrepTool: React.FC<VivaPrepToolProps> = ({
  profile,
  onSaveToLibrary,
  onProgress,
}) => {
  const [subject, setSubject] = useState(profile.subjects[0] || 'Science');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'intermediate' | 'difficult' | 'mixed'>(
    'mixed',
  );
  const [questions, setQuestions] = useState<VivaQuestionItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [showSuggested, setShowSuggested] = useState(false);
  const [evaluations, setEvaluations] = useState<Record<string, VivaEvaluation>>({});
  const [loading, setLoading] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<'start' | 'evaluate' | null>(null);

  const runStart = async () => {
    setError(null);
    setFailedAction(null);
    if (!topic.trim()) {
      setError('Enter a topic to prepare viva questions.');
      return;
    }
    setLoading(true);
    setQuestions([]);
    setEvaluations({});
    setActiveIndex(0);
    setStudentAnswer('');
    setShowSuggested(false);
    setSaved(false);
    try {
      const res = await studyApi.startViva({
        subject: subject.trim() || 'General',
        topic: topic.trim(),
        difficulty,
        count: 5,
        educationProfile: profile,
      });
      setQuestions(res.questions);
    } catch (err) {
      setFailedAction('start');
      setError(err instanceof Error ? err.message : 'Unable to start viva session.');
    } finally {
      setLoading(false);
    }
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    await runStart();
  };

  const currentQuestion = questions[activeIndex];
  const currentEval = currentQuestion ? evaluations[currentQuestion.id] : undefined;

  const runEvaluateAnswer = async () => {
    if (!currentQuestion || !studentAnswer.trim()) return;
    setEvaluating(true);
    setError(null);
    setFailedAction(null);
    try {
      const res = await studyApi.evaluateViva({
        question: currentQuestion.question,
        suggestedAnswer: currentQuestion.suggestedAnswer,
        studentAnswer: studentAnswer.trim(),
        educationProfile: profile,
      });
      setEvaluations((prev) => ({ ...prev, [currentQuestion.id]: res }));
      onProgress('viva');
    } catch (err) {
      setFailedAction('evaluate');
      setError(err instanceof Error ? err.message : 'Could not evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleEvaluateAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    await runEvaluateAnswer();
  };

  const handleSaveViva = async () => {
    if (questions.length === 0 || saved) return;
    const md = questions
      .map(
        (q, i) =>
          `### Viva Q${i + 1} (${q.difficulty})\n**Question:** ${q.question}\n**Suggested Answer:** ${q.suggestedAnswer}\n**Key Points:** ${q.keyPoints.join(' · ')}`,
      )
      .join('\n\n');
    await onSaveToLibrary({
      itemType: 'viva',
      title: `Viva Prep: ${topic}`,
      subject,
      educationStage: profile.educationStage,
      summary: `${questions.length} oral viva questions (${difficulty})`,
      contentMarkdown: md,
      isFavorite: false,
    });
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Viva Preparation
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
            <Sparkles className="w-3 h-3" />
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Practise oral exam questions one at a time in a conversational mock viva with instant
          examiner feedback.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleStart}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Titration Lab, Operating Systems Deadlocks"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Difficulty Progression
            </label>
            <select
              value={difficulty}
              onChange={(e) =>
                setDifficulty(
                  e.target.value as 'easy' | 'intermediate' | 'difficult' | 'mixed',
                )
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
            >
              <option value="mixed">Progressive (Easy → Difficult)</option>
              <option value="easy">Easy</option>
              <option value="intermediate">Intermediate</option>
              <option value="difficult">Difficult</option>
            </select>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              {failedAction && (
                <button
                  type="button"
                  onClick={() => (failedAction === 'start' ? runStart() : runEvaluateAnswer())}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Retry
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Preparing viva...
              </>
            ) : (
              'Start Mock Viva'
            )}
          </button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 min-h-[420px]">
          {questions.length === 0 && !loading && (
            <div className="py-16 text-center">
              <Mic className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                Mock Viva Examiner
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Practise answering one viva question at a time, check examiner expectations, and
                receive targeted follow-up probes.
              </p>
            </div>
          )}

          {currentQuestion && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    Question {activeIndex + 1} / {questions.length}
                  </span>
                  <span className="text-xs font-semibold text-[#4B5D2A] dark:text-lime-400 capitalize">
                    {currentQuestion.difficulty}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveViva}
                    disabled={saved}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {saved ? <Check className="w-3.5 h-3.5 text-[#0D9488]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    {saved ? 'Saved' : 'Save Set'}
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => {
                      setActiveIndex((i) => i - 1);
                      setStudentAnswer('');
                      setShowSuggested(false);
                    }}
                    aria-label="Previous viva question"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex === questions.length - 1}
                    onClick={() => {
                      setActiveIndex((i) => i + 1);
                      setStudentAnswer('');
                      setShowSuggested(false);
                    }}
                    aria-label="Next viva question"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 mb-1">
                  Examiner asks:
                </p>
                <p className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                  {currentQuestion.question}
                </p>
              </div>

              <form onSubmit={handleEvaluateAnswer} className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Your Answer
                </label>
                <textarea
                  rows={4}
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder="Explain your answer clearly as you would in an oral viva..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={evaluating || !studentAnswer.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {evaluating ? 'Reviewing...' : 'Submit for AI Feedback'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSuggested((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-xl text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {showSuggested ? 'Hide Suggested Answer' : 'View Suggested Answer'}
                  </button>
                </div>
              </form>

              {currentEval && (
                <div className="p-5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0D9488] dark:text-teal-400">
                      Examiner Feedback · {currentEval.clarityRating}
                    </span>
                    <span className="font-mono text-sm font-bold text-[#0F2442] dark:text-white tabular-nums">
                      {currentEval.scoreOutOf10} / 10
                    </span>
                  </div>
                  <p className="text-sm text-[#0F2442] dark:text-slate-100 leading-relaxed">
                    {currentEval.feedback}
                  </p>
                  {currentEval.strengths.length > 0 && (
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">What worked well: </span>
                      {currentEval.strengths.join(' · ')}
                    </p>
                  )}
                  {currentEval.missingConcepts && currentEval.missingConcepts.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Missing Concepts
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {currentEval.missingConcepts.map((mc, idx) => (
                          <li key={idx}>{mc}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {currentEval.improvements.length > 0 && (
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">Refine next: </span>
                      {currentEval.improvements.join(' · ')}
                    </p>
                  )}
                  {currentEval.followUpQuestion && (
                    <div className="pt-2 border-t border-teal-200 dark:border-teal-800 text-xs text-[#0F2442] dark:text-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold">Examiner follow-up probe: </span>
                        {currentEval.followUpQuestion}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setStudentAnswer(
                            `Follow-up response ("${currentEval.followUpQuestion}"):\n`,
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#0D9488] text-white font-semibold hover:bg-teal-700 cursor-pointer shrink-0"
                      >
                        Answer Follow-Up
                      </button>
                    </div>
                  )}
                </div>
              )}

              {showSuggested && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                  <p className="font-semibold text-[#0F2442] dark:text-white">
                    Suggested Model Answer
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {currentQuestion.suggestedAnswer}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    <span className="font-semibold">Key points: </span>
                    {currentQuestion.keyPoints.join(' · ')}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
