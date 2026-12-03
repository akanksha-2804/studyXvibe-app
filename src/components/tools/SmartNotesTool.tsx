import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { LearnerProfile, LibraryItem, NoteStyle } from '../../types/study';
import {
  downloadItemAsDocx,
  downloadItemAsPdf,
  downloadItemAsTxt,
  readStudyFile,
  studyApi,
  type UploadedMaterialPayload,
} from '../../services/studyApi';
import { MarkdownView } from '../MarkdownView';

interface SmartNotesToolProps {
  profile: LearnerProfile;
  prefill?: { topic: string; subject: string } | null;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onProgress: (type: 'notes') => void;
}

export const SmartNotesTool: React.FC<SmartNotesToolProps> = ({
  profile,
  prefill,
  onSaveToLibrary,
  onProgress,
}) => {
  const [topic, setTopic] = useState(prefill?.topic || '');
  const [subject, setSubject] = useState(prefill?.subject || profile.subjects[0] || 'General');
  const [style, setStyle] = useState<NoteStyle>('detailed');
  const [material, setMaterial] = useState<UploadedMaterialPayload | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ title: string; markdown: string; summary: string } | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (prefill) {
      setTopic(prefill.topic);
      setSubject(prefill.subject);
    }
  }, [prefill]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const payload = await readStudyFile(file);
      setMaterial(payload);
      if (!topic.trim()) {
        setTopic(file.name.replace(/\.[^.]+$/, ''));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read that file.');
    }
  };

  const runGeneration = async () => {
    setError(null);
    setSaved(false);
    if (!topic.trim() && !material) {
      setError('Enter a topic or upload a study document first.');
      return;
    }
    setLoading(true);
    try {
      const generated = await studyApi.generateNotes({
        topic: topic.trim(),
        subject: subject.trim() || 'General',
        style,
        educationProfile: profile,
        material,
      });
      setResult(generated);
      onProgress('notes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate notes.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration();
  };

  const buildVirtualItem = (): LibraryItem => ({
    id: 'preview',
    ownerId: profile.uid,
    itemType: 'notes',
    title: result?.title || topic || 'Smart Notes',
    subject: subject || 'General',
    educationStage: profile.educationStage,
    summary: result?.summary || '',
    contentMarkdown: result?.markdown || '',
    isFavorite: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSave = async () => {
    if (!result || saved) return;
    await onSaveToLibrary({
      itemType: 'notes',
      title: result.title,
      subject: subject || 'General',
      educationStage: profile.educationStage,
      summary: result.summary,
      contentMarkdown: result.markdown,
      isFavorite: false,
    });
    setSaved(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Smart Notes Generator
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[11px] font-semibold text-[#1D63DC] dark:text-sky-300">
            <Sparkles className="w-3 h-3" />
            Powered by Gemini
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Generate structured notes, exam-oriented answers, definitions, and last-minute revision
          sheets tailored for{' '}
          <span className="font-medium text-[#0F2442] dark:text-white">
            {profile.educationStage}
          </span>
          .
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4"
        >
          <div>
            <label
              htmlFor="notes-topic"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Topic or Chapter
            </label>
            <input
              id="notes-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Cellular Respiration, Binary Trees, Keynesian Economics"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div>
            <label
              htmlFor="notes-subject"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Subject
            </label>
            <input
              id="notes-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Biology"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
            />
          </div>

          <div>
            <p className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Note Format
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'short', label: 'Short Notes' },
                  { id: 'detailed', label: 'Detailed Notes' },
                  { id: 'revision', label: 'Revision Notes' },
                  { id: 'exam', label: 'Exam-Oriented' },
                  { id: 'last_minute', label: 'Last-Minute Sheet' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                    opt.id === 'last_minute' ? 'col-span-2' : ''
                  } ${
                    style === opt.id
                      ? 'bg-[#1D63DC] text-white border-[#1D63DC]'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Upload PDF or Document (optional)
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-[#1D63DC] hover:text-[#1D63DC] dark:hover:text-sky-400 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{material ? material.fileName : 'Choose PDF, TXT, MD, or Image'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md,.csv,image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200 break-words leading-relaxed flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={runGeneration}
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
                Generating notes...
              </>
            ) : (
              'Generate Smart Notes'
            )}
          </button>
        </form>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 min-h-[420px]">
          {!result && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 px-6">
              <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
              <p className="font-display font-bold text-[#0F2442] dark:text-white">
                Your structured study notes will appear here
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                Enter a topic or upload a PDF on the left to generate definitions, examples, key
                takeaways, and exportable PDF/DOCX/TXT sheets.
              </p>
            </div>
          )}

          {loading && (
            <div className="space-y-3 py-8 animate-pulse">
              <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-5/6" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-4/5" />
            </div>
          )}

          {result && !loading && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {subject} · {style.replace('_', ' ')}
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
                    {result.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saved}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0D9488] text-white rounded-lg hover:bg-teal-700 disabled:opacity-70 cursor-pointer"
                  >
                    {saved ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    {saved ? 'Saved to Library' : 'Save to Library'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsPdf(buildVirtualItem())}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsDocx(buildVirtualItem())}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsTxt(buildVirtualItem())}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    TXT
                  </button>
                </div>
              </div>

              <MarkdownView content={result.markdown} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
