import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
  Swords,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  LearnerProfile,
  LibraryItem,
  QuizEvaluationResult,
  QuizQuestion,
  QuizQuestionType,
} from '../../types/study';
import {
  readStudyFile,
  studyApi,
  type UploadedMaterialPayload,
} from '../../services/studyApi';
import { gradeObjectiveQuestions } from '../../utils/learningLogic';

interface SmartQuizToolProps {
  profile: LearnerProfile;
  prefill?: { topic: string; subject: string } | null;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onCreateChallenge: (payload: { subject: string; topic: string; score: number; totalQuestions: number }) => Promise<void>;
  onProgress: (type: 'quiz') => void;
}

export const SmartQuizTool: React.FC<SmartQuizToolProps> = ({
  profile,
  prefill,
  onSaveToLibrary,
  onCreateChallenge,
  onProgress,
}) => {
  const [subject, setSubject] = useState(prefill?.subject || profile.subjects[0] || 'Science');
  const [topic, setTopic] = useState(prefill?.topic || '');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [selectedTypes, setSelectedTypes] = useState<QuizQuestionType[]>([
    'mcq',
    'true_false',
    'fill_blank',
    'short_answer',
  ]);
  const [material, setMaterial] = useState<UploadedMaterialPayload | undefined>();
  const [quizTitle, setQuizTitle] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evaluation, setEvaluation] = useState<QuizEvaluationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gradingWarning, setGradingWarning] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [challenged, setChallenged] = useState(false);

  useEffect(() => {
    if (prefill) {
      setSubject(prefill.subject);
      setTopic(prefill.topic);
    }
  }, [prefill]);

  const toggleType = (type: QuizQuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(type)
        ? prev.length > 1
          ? prev.filter((t) => t !== type)
          : prev
        : [...prev, type],
    );
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = await readStudyFile(file);
      setMaterial(payload);
      if (!topic.trim()) setTopic(file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to attach file.');
    }
  };

  const runGenerate = async () => {
    setError(null);
    setGradingWarning(null);
    if (!topic.trim() && !material) {
      setError('Enter a topic or upload notes to generate a quiz.');
      return;
    }
    setLoading(true);
    setEvaluation(null);
    setAnswers({});
    setSaved(false);
    setChallenged(false);
    try {
      const res = await studyApi.generateQuiz({
        subject: subject.trim() || 'General',
        topic: topic.trim(),
        difficulty,
        questionCount,
        questionTypes: selectedTypes,
        educationProfile: profile,
        material,
      });
      setQuizTitle(res.title);
      setQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGenerate();
  };

  const handleSubmitQuiz = async () => {
    if (questions.length === 0) return;
    setGrading(true);
    setError(null);
    setGradingWarning(null);
    try {
      const baseEval = gradeObjectiveQuestions(questions, answers);

      // Use Gemini to grade short-answer questions semantically when present
      const shortItems = questions
        .filter((q) => q.type === 'short_answer' && (answers[q.id] ?? '').trim().length > 0)
        .map((q) => ({
          question: q.question,
          expectedAnswer: q.correctAnswer,
          userAnswer: answers[q.id],
          subtopic: q.subtopic,
        }));

      if (shortItems.length > 0) {
        try {
          const { evaluations } = await studyApi.gradeShortAnswers({
            items: shortItems,
            educationProfile: profile,
          });
          let idx = 0;
          baseEval.questionResults = baseEval.questionResults.map((qr) => {
            const qObj = questions.find((q) => q.id === qr.questionId);
            if (qObj?.type === 'short_answer' && (answers[qObj.id] ?? '').trim().length > 0) {
              const aiEval = evaluations[idx++];
              if (aiEval) {
                return { ...qr, isCorrect: aiEval.isCorrect, aiNote: aiEval.note };
              }
            }
            return qr;
          });
          baseEval.correctCount = baseEval.questionResults.filter((r) => r.isCorrect).length;
          baseEval.scorePercent = Math.round(
            (baseEval.correctCount / Math.max(1, baseEval.totalQuestions)) * 100,
          );
          const weak = Array.from(
            new Set(baseEval.questionResults.filter((r) => !r.isCorrect).map((r) => r.subtopic)),
          );
          baseEval.weakTopics = weak;
          baseEval.recommendedRevision =
            weak.length > 0
              ? weak.map((t) => `Review key concepts and worked examples in ${t}`)
              : ['Strong mastery across every tested subtopic'];
        } catch {
          setGradingWarning(
            'Gemini semantic grading for short answers was temporarily unavailable, so keyword-based scoring was applied.',
          );
        }
      }

      setEvaluation(baseEval);
      onProgress('quiz');
    } finally {
      setGrading(false);
    }
  };

  const handleSaveQuiz = async () => {
    if (questions.length === 0 || saved) return;
    const md = questions
      .map(
        (q, i) =>
          `### Q${i + 1} (${q.type.toUpperCase()}) — ${q.subtopic}\n${q.question}\n**Answer:** ${q.correctAnswer}\n*Explanation:* ${q.explanation}`,
      )
      .join('\n\n');
    await onSaveToLibrary({
      itemType: 'quiz',
      title: quizTitle || `${topic} Quiz`,
      subject,
      educationStage: profile.educationStage,
      summary: `${questions.length} questions (${difficulty})`,
      contentMarkdown: md,
      isFavorite: false,
    });
    setSaved(true);
  };

  const handleChallengeFriend = async () => {
    if (!evaluation || challenged) return;
    await onCreateChallenge({
      subject,
      topic: topic || quizTitle,
      score: evaluation.scorePercent,
      totalQuestions: evaluation.totalQuestions,
    });
    setChallenged(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Smart Quiz Generator
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-lime-50 dark:bg-lime-950/60 border border-lime-200 dark:border-lime-800 text-[11px] font-semibold text-[#4B5D2A] dark:text-lime-300">
            <Sparkles className="w-3 h-3" />
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Test yourself with MCQs, True/False, fill-in-the-blanks, and short answers with instant
          weak-topic diagnostics.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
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
              placeholder="e.g. Thermodynamics, French Revolution, Arrays"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Questions
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
              >
                <option value={3}>3</option>
                <option value={5}>5</option>
                <option value={8}>8</option>
                <option value={10}>10</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Question Formats
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'mcq', label: 'MCQs' },
                  { id: 'true_false', label: 'True / False' },
                  { id: 'fill_blank', label: 'Fill Blanks' },
                  { id: 'short_answer', label: 'Short Answer' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => toggleType(fmt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    selectedTypes.includes(fmt.id)
                      ? 'bg-[#0F2442] dark:bg-[#1D63DC] text-white border-[#0F2442] dark:border-[#1D63DC]'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#1D63DC] cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{material ? material.fileName : 'Or upload notes / PDF'}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv,image/*"
              onChange={handleUpload}
              className="sr-only"
            />
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={runGenerate}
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
                Building quiz...
              </>
            ) : (
              'Generate Quiz'
            )}
          </button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 min-h-[420px]">
          {questions.length === 0 && !loading && (
            <div className="py-16 text-center">
              <CheckCircle2 className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                Ready when you are
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure your quiz on the left and start practicing.
              </p>
            </div>
          )}

          {questions.length > 0 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {subject} · {difficulty} · {questions.length} questions
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
                    {quizTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleSaveQuiz}
                  disabled={saved}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {saved ? <Check className="w-3.5 h-3.5 text-[#0D9488]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  {saved ? 'Saved' : 'Save Quiz'}
                </button>
              </div>

              {gradingWarning && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <span>{gradingWarning}</span>
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Retry AI Grading
                  </button>
                </div>
              )}

              {evaluation && (
                <div className="p-5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#0D9488] dark:text-teal-400">
                        Quiz Complete
                      </p>
                      <p className="font-display text-2xl font-bold text-[#0F2442] dark:text-white tabular-nums">
                        {evaluation.correctCount}/{evaluation.totalQuestions} Correct ({evaluation.scorePercent}%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleChallengeFriend}
                      disabled={challenged}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F59E0B] text-[#0F2442] text-xs font-bold rounded-xl hover:bg-amber-400 cursor-pointer"
                    >
                      <Swords className="w-4 h-4" />
                      {challenged ? 'Published to Vibe Challenges' : 'Challenge Friends with This Quiz'}
                    </button>
                  </div>

                  {evaluation.weakTopics.length > 0 && (
                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-[#0F2442] dark:text-white">
                        Topics to revisit:{' '}
                      </span>
                      {evaluation.weakTopics.join(', ')}
                    </div>
                  )}
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-[#0F2442] dark:text-white">
                      Recommended next step:{' '}
                    </span>
                    {evaluation.recommendedRevision[0]}
                  </div>
                </div>
              )}

              <div className="space-y-5">
                {questions.map((q, idx) => {
                  const res = evaluation?.questionResults.find((r) => r.questionId === q.id);
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Question {idx + 1} · {q.subtopic}
                        </span>
                        {res && (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              res.isCorrect ? 'text-[#0D9488] dark:text-teal-400' : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {res.isCorrect ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" /> Needs review
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <p className="text-sm font-semibold text-[#0F2442] dark:text-white mb-3">
                        {q.question}
                      </p>

                      {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => {
                            const selected = answers[q.id] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={Boolean(evaluation)}
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                                  selected
                                    ? 'border-[#1D63DC] bg-blue-50 dark:bg-blue-950/40 text-[#0F2442] dark:text-white'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-500'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <input
                          type="text"
                          disabled={Boolean(evaluation)}
                          value={answers[q.id] ?? ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder={
                            q.type === 'fill_blank'
                              ? 'Type the missing word or phrase...'
                              : 'Write a concise answer...'
                          }
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                        />
                      )}

                      {res && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 text-xs space-y-1">
                          <p className="text-[#0F2442] dark:text-white">
                            <span className="font-semibold">Answer:</span> {q.correctAnswer}
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">{q.explanation}</p>
                          {res.aiNote && (
                            <p className="text-[#0D9488] dark:text-teal-400">{res.aiNote}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!evaluation && (
                <button
                  type="button"
                  disabled={grading}
                  onClick={handleSubmitQuiz}
                  className="px-6 py-3 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] disabled:opacity-60 cursor-pointer"
                >
                  {grading ? 'Evaluating answers...' : 'Submit Quiz & See Results'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
