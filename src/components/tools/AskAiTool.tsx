import React, { useEffect, useState } from 'react';
import { Loader2, MessageSquare, RotateCcw, Send, Sparkles, Upload } from 'lucide-react';
import type { ExplanationStyle, LearnerProfile } from '../../types/study';
import {
  readStudyFile,
  studyApi,
  type UploadedMaterialPayload,
} from '../../services/studyApi';
import { MarkdownView } from '../MarkdownView';

interface AskAiToolProps {
  profile: LearnerProfile;
  prefill?: { topic: string; subject: string } | null;
  onProgress: (type: 'ask') => void;
}

interface TutorTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  style?: ExplanationStyle;
  followUps?: string[];
}

export const AskAiTool: React.FC<AskAiToolProps> = ({ profile, prefill, onProgress }) => {
  const [question, setQuestion] = useState('');
  const [style, setStyle] = useState<ExplanationStyle>('simple');
  const [material, setMaterial] = useState<UploadedMaterialPayload | undefined>();
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);

  useEffect(() => {
    if (prefill?.topic) {
      setQuestion(`Explain ${prefill.topic} in ${prefill.subject}`);
    }
  }, [prefill]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = await readStudyFile(file);
      setMaterial(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach file.');
    }
  };

  const askQuestion = async (promptText: string, isRetry = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setError(null);
    setFailedPrompt(null);

    let historyForCall = turns;
    if (!isRetry) {
      const userTurn: TutorTurn = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        style,
      };
      historyForCall = [...turns, userTurn];
      setTurns(historyForCall);
      setQuestion('');
    }
    setLoading(true);

    try {
      const res = await studyApi.askTutor({
        question: trimmed,
        style,
        history: historyForCall.map((t) => ({ role: t.role, text: t.text })),
        educationProfile: profile,
        material,
      });
      setTurns((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          style,
          followUps: res.followUps,
        },
      ]);
      onProgress('ask');
    } catch (err) {
      setFailedPrompt(trimmed);
      setError(err instanceof Error ? err.message : 'Unable to reach Ask AI.');
    } finally {
      setLoading(false);
    }
  };

  const styleOptions: Array<{ id: ExplanationStyle; label: string }> = [
    { id: 'simple', label: 'Simple' },
    { id: 'detailed', label: 'Detailed' },
    { id: 'example', label: 'Example-Based' },
    { id: 'story', label: 'Story-Based' },
    { id: 'exam', label: 'Exam-Oriented' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
              Ask AI — Personal Learning Tutor
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold text-[#0D9488] dark:text-teal-300">
              <Sparkles className="w-3 h-3" />
              Powered by Gemini
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Switch explanation styles anytime and upload notes to ask questions with session context.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-[#0F2442] dark:text-slate-200 hover:border-[#1D63DC] cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-[#1D63DC] dark:text-sky-400" />
          <span>{material ? `Attached: ${material.fileName}` : 'Attach Study Material'}</span>
          <input
            type="file"
            accept=".pdf,.txt,.md,.csv,image/*"
            onChange={handleFileUpload}
            className="sr-only"
          />
        </label>
      </div>

      {/* Style Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1">
          Explanation style:
        </span>
        {styleOptions.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setStyle(opt.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              style === opt.id
                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Conversation Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col min-h-[460px]">
        <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[540px]">
          {turns.length === 0 && (
            <div className="py-12 text-center max-w-md mx-auto">
              <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                Ask anything you&apos;re studying right now
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5">
                Pick a style above—like Story-Based or Exam-Oriented—and explore step by step.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  `Explain a core idea in ${profile.subjects[0] || 'Science'} simply`,
                  'Give me a real-world example of Bayes theorem',
                  'Break down Newton’s third law like a story',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => askQuestion(sample)}
                    className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:border-[#1D63DC] cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-3xl rounded-2xl px-5 py-3.5 ${
                  turn.role === 'user'
                    ? 'bg-[#0F2442] dark:bg-[#1D63DC] text-white text-sm'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-slate-100'
                }`}
              >
                {turn.role === 'user' ? (
                  <p>{turn.text}</p>
                ) : (
                  <div>
                    <MarkdownView content={turn.text} />
                    {turn.followUps && turn.followUps.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-2">
                        {turn.followUps.map((f, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => askQuestion(f)}
                            className="text-left text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#1D63DC] dark:text-sky-400 hover:border-[#1D63DC] cursor-pointer"
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#0D9488]" />
              Thinking through your question...
            </div>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {failedPrompt && (
              <button
                type="button"
                onClick={() => askQuestion(failedPrompt, true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-700 space-y-2"
        >
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask an academic question or follow-up..."
              className="flex-1 px-4 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-between">
            <span>Multi-turn context enabled for {profile.educationStage}</span>
            <span>Powered by Gemini</span>
          </p>
        </form>
      </div>
    </div>
  );
};
