import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { LearnerProfile, LibraryItem, TeachBackEvaluation } from '../../types/study';
import { studyApi } from '../../services/studyApi';

interface TeachBackToolProps {
  profile: LearnerProfile;
  prefill?: { topic: string; subject: string } | null;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onProgress: (type: 'teach_back') => void;
}

export const TeachBackTool: React.FC<TeachBackToolProps> = ({
  profile,
  prefill,
  onSaveToLibrary,
  onProgress,
}) => {
  const [subject, setSubject] = useState(prefill?.subject || profile.subjects[0] || 'Science');
  const [topic, setTopic] = useState(prefill?.topic || '');
  const [explanation, setExplanation] = useState('');
  const [result, setResult] = useState<TeachBackEvaluation | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefill) {
      setTopic(prefill.topic);
      setSubject(prefill.subject);
    }
  }, [prefill]);

  const runEvaluate = async () => {
    setError(null);
    setSaved(false);
    if (!topic.trim() || explanation.trim().length < 15) {
      setError('Enter the topic name and explain it in at least a couple of sentences.');
      return;
    }
    setLoading(true);
    try {
      const res = await studyApi.evaluateTeachBack({
        topic: topic.trim(),
        subject: subject.trim() || 'General',
        studentExplanation: explanation.trim(),
        educationProfile: profile,
      });
      setResult(res);
      onProgress('teach_back');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate your explanation.');
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runEvaluate();
  };

  const handleSave = async () => {
    if (!result || saved) return;
    const md = [
      `# Teach-Back Coaching: ${topic}`,
      `Clarity Score: ${result.clarityScore}/100`,
      `## Your Explanation\n${explanation}`,
      `## Concepts You Explained Well\n${result.understoodCorrectly.map((c) => `- ${c}`).join('\n')}`,
      `## Concepts Missing or Needing Clarification\n${result.missingOrIncorrect.map((c) => `- ${c}`).join('\n')}`,
      `## Coach Feedback\n${result.constructiveFeedback}`,
      `## Suggested Revision\n${result.suggestedRevision.map((c) => `- ${c}`).join('\n')}`,
    ].join('\n\n');

    await onSaveToLibrary({
      itemType: 'notes',
      title: `Teach-Back: ${topic}`,
      subject,
      educationStage: profile.educationStage,
      summary: `Clarity ${result.clarityScore}/100 · ${result.constructiveFeedback.slice(0, 140)}`,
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
            Teach-Back Mode — Learn by Explaining
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 text-[11px] font-semibold text-orange-700 dark:text-orange-300">
            <Sparkles className="w-3 h-3" />
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Explain any concept in your own words. studyXvibe checks true understanding rather than
          memorization and points out what to refine.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleEvaluate}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4"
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
              Concept you are teaching
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. How HTTP/HTTPS works, Osmosis, Supply & Demand"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Explain it in your own words
            </label>
            <textarea
              rows={7}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Imagine teaching this to a curious friend who has never seen it before..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={runEvaluate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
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
                Checking your explanation...
              </>
            ) : (
              'Check My Understanding'
            )}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 min-h-[420px]">
          {!result && !loading && (
            <div className="py-16 text-center">
              <Sparkles className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                If you can explain it simply, you own it
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Write your explanation without looking at notes. Our AI coach highlights what you
                understood accurately and any missing links.
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Teach-Back Review</p>
                  <p className="font-display text-2xl font-bold text-[#0F2442] dark:text-white tabular-nums">
                    Clarity: {result.clarityScore}/100
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saved}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0D9488] text-white rounded-xl hover:bg-teal-700 cursor-pointer"
                >
                  {saved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  {saved ? 'Saved to Library' : 'Save Feedback'}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-[#0F2442] dark:text-slate-100 leading-relaxed">
                {result.constructiveFeedback}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0D9488] dark:text-teal-400 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Concepts You Understood Correctly
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {result.understoodCorrectly.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>

              {result.missingOrIncorrect.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#E86A52] dark:text-orange-400 mb-2 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    Missing or Incorrect Concepts
                  </h3>
                  <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                    {result.missingOrIncorrect.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[#0F2442] dark:text-white mb-2">
                  What to Revise Next
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {result.suggestedRevision.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
