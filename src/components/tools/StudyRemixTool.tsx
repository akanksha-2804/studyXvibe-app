import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  Loader2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { LearnerProfile, LibraryItem, StudyRemixResult } from '../../types/study';
import {
  downloadItemAsDocx,
  readStudyFile,
  studyApi,
  type UploadedMaterialPayload,
} from '../../services/studyApi';
import { MarkdownView } from '../MarkdownView';

interface StudyRemixToolProps {
  profile: LearnerProfile;
  prefill?: { topic: string; subject: string } | null;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onProgress: (type: 'remix') => void;
}

type RemixTab =
  | 'summary'
  | 'notes'
  | 'flashcards'
  | 'mcqs'
  | 'revision'
  | 'questions'
  | 'concepts';

export const StudyRemixTool: React.FC<StudyRemixToolProps> = ({
  profile,
  prefill,
  onSaveToLibrary,
  onProgress,
}) => {
  const [title, setTitle] = useState(prefill?.topic || '');
  const [subject, setSubject] = useState(prefill?.subject || profile.subjects[0] || 'General');
  const [pastedNotes, setPastedNotes] = useState('');
  const [material, setMaterial] = useState<UploadedMaterialPayload | undefined>();
  const [remix, setRemix] = useState<StudyRemixResult | null>(null);
  const [activeTab, setActiveTab] = useState<RemixTab>('summary');
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefill) {
      setTitle(prefill.topic);
      setSubject(prefill.subject);
    }
  }, [prefill]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const payload = await readStudyFile(file);
      setMaterial(payload);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read uploaded file.');
    }
  };

  const runRemix = async () => {
    setError(null);
    if (!material && !pastedNotes.trim() && !title.trim()) {
      setError('Upload a PDF/document or paste study notes to remix.');
      return;
    }
    setLoading(true);
    setSaved(false);
    setCardIndex(0);
    setCardFlipped(false);
    setMcqAnswers({});
    try {
      const combinedMaterial: UploadedMaterialPayload = material
        ? {
            ...material,
            textContent: [material.textContent, pastedNotes.trim()].filter(Boolean).join('\n\n'),
          }
        : {
            fileName: title || 'Study Material',
            mimeType: 'text/plain',
            textContent: pastedNotes.trim() || `Topic: ${title} (${subject})`,
          };

      const res = await studyApi.generateRemix({
        title: title.trim() || material?.fileName || 'Remixed Material',
        subject: subject.trim() || 'General',
        educationProfile: profile,
        material: combinedMaterial,
      });
      setRemix(res);
      setActiveTab('summary');
      onProgress('remix');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Study Remix failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemix = async (e: React.FormEvent) => {
    e.preventDefault();
    await runRemix();
  };

  const buildCompiledMarkdown = (pack: StudyRemixResult) =>
    [
      `# ${pack.sourceTitle} — Study Remix Pack`,
      `## Quick Summary\n${pack.quickSummary}`,
      `## Structured Notes\n${pack.structuredNotes}`,
      `## Revision Sheet\n${pack.revisionSheet.map((r) => `- ${r}`).join('\n')}`,
      `## Flashcards\n${pack.flashcards.map((c, i) => `${i + 1}. **${c.front}** — ${c.back}`).join('\n')}`,
      `## Important Questions\n${pack.importantQuestions.map((q, i) => `${i + 1}. **${q.question}**\n${q.answer}`).join('\n\n')}`,
    ].join('\n\n');

  const handleSaveRemixPack = async () => {
    if (!remix || saved) return;
    await onSaveToLibrary({
      itemType: 'flashcards',
      title: `${remix.sourceTitle} (Study Remix)`,
      subject: remix.subject || subject,
      educationStage: profile.educationStage,
      summary: remix.quickSummary.slice(0, 200),
      contentMarkdown: buildCompiledMarkdown(remix),
      isFavorite: false,
    });
    setSaved(true);
  };

  const tabs: Array<{ id: RemixTab; label: string }> = [
    { id: 'summary', label: 'Quick Summary' },
    { id: 'notes', label: 'Structured Notes' },
    { id: 'flashcards', label: 'Flashcards' },
    { id: 'mcqs', label: 'MCQs' },
    { id: 'revision', label: 'Revision Sheet' },
    { id: 'questions', label: 'Important Qs' },
    { id: 'concepts', label: 'Concepts' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Study Remix — One Source, Seven Formats
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-[#E11D48] dark:text-rose-300">
            <Sparkles className="w-3 h-3" />
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Upload one PDF or paste notes to transform it into linked notes, flashcards, MCQs,
          revision sheets, important questions, summaries, and concept explainers.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleRemix}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Material Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 4: Electromagnetic Induction"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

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

          <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#1D63DC] cursor-pointer">
            <Upload className="w-4 h-4 text-[#E86A52]" />
            <span>{material ? material.fileName : 'Upload PDF, TXT, MD, or Image'}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv,image/*"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Or Paste Material / Key Excerpts
            </label>
            <textarea
              rows={5}
              value={pastedNotes}
              onChange={(e) => setPastedNotes(e.target.value)}
              placeholder="Paste lecture notes, textbook paragraphs, or article content..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={runRemix}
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
            className="w-full py-2.5 px-4 bg-[#E86A52] text-white text-sm font-semibold rounded-xl hover:bg-[#d65a42] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Remixing 7 formats...
              </>
            ) : (
              'Remix Material'
            )}
          </button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 min-h-[460px]">
          {!remix && !loading && (
            <div className="py-16 text-center">
              <Layers className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                Your 7-in-1 Study Remix workspace
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Everything generated stays linked to your uploaded source so you can switch between
                reading, flashcards, and self-testing effortlessly.
              </p>
            </div>
          )}

          {loading && (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#E86A52] mx-auto" />
              <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                Creating notes, flashcards, MCQs, and revision sheet from your material...
              </p>
            </div>
          )}

          {remix && !loading && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Linked to: {remix.sourceTitle}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
                    {remix.sourceTitle}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadItemAsDocx({
                        id: 'remix',
                        ownerId: profile.uid,
                        itemType: 'flashcards',
                        title: `${remix.sourceTitle} (Study Remix)`,
                        subject: remix.subject || subject,
                        educationStage: profile.educationStage,
                        summary: '',
                        contentMarkdown: buildCompiledMarkdown(remix),
                        isFavorite: false,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRemixPack}
                    disabled={saved}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0D9488] text-white rounded-xl hover:bg-teal-700 cursor-pointer"
                  >
                    {saved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    {saved ? 'Saved Pack to Library' : 'Save Remix Pack'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-white dark:bg-slate-700 text-[#0F2442] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'summary' && (
                <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {remix.quickSummary}
                </div>
              )}

              {activeTab === 'notes' && <MarkdownView content={remix.structuredNotes} />}

              {activeTab === 'flashcards' && remix.flashcards.length > 0 && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setCardFlipped((f) => !f)}
                    className="w-full min-h-[220px] p-8 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-center flex flex-col items-center justify-center gap-3 hover:border-[#1D63DC] transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-[#1D63DC] dark:text-sky-400 flex items-center gap-1">
                      <RotateCw className="w-3.5 h-3.5" />
                      {cardFlipped ? 'Answer (click to flip)' : 'Prompt (click to flip)'}
                    </span>
                    <p className="font-display text-lg font-bold text-[#0F2442] dark:text-white max-w-lg">
                      {cardFlipped
                        ? remix.flashcards[cardIndex].back
                        : remix.flashcards[cardIndex].front}
                    </p>
                    {!cardFlipped && remix.flashcards[cardIndex].hint && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Hint: {remix.flashcards[cardIndex].hint}
                      </p>
                    )}
                  </button>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      disabled={cardIndex === 0}
                      onClick={() => {
                        setCardIndex((i) => i - 1);
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Card {cardIndex + 1} of {remix.flashcards.length}
                    </span>
                    <button
                      type="button"
                      disabled={cardIndex === remix.flashcards.length - 1}
                      onClick={() => {
                        setCardIndex((i) => i + 1);
                        setCardFlipped(false);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 disabled:opacity-40 cursor-pointer"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'mcqs' && (
                <div className="space-y-4">
                  {remix.mcqs.map((q, qIdx) => {
                    const chosen = mcqAnswers[qIdx];
                    return (
                      <div
                        key={qIdx}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 space-y-2.5"
                      >
                        <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const isPicked = chosen === oIdx;
                            const isCorrect = oIdx === q.correctIndex;
                            let cls =
                              'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-500';
                            if (chosen !== undefined) {
                              if (isCorrect)
                                cls =
                                  'border-[#0D9488] bg-teal-50 dark:bg-teal-950/40 text-[#0F2442] dark:text-teal-200';
                              else if (isPicked)
                                cls =
                                  'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => setMcqAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                                className={`text-left px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {chosen !== undefined && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'revision' && (
                <ul className="space-y-2.5">
                  {remix.revisionSheet.map((point, idx) => (
                    <li
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-[#0F2442] dark:text-slate-100"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === 'questions' && (
                <div className="space-y-3">
                  {remix.importantQuestions.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50"
                    >
                      <p className="text-sm font-semibold text-[#0F2442] dark:text-white mb-1.5">
                        {idx + 1}. {item.question}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'concepts' && (
                <div className="space-y-3">
                  {remix.conceptExplanations.map((c, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white mb-1">
                        {c.concept}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {c.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
