import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  FilePlus2,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import type { LearnerProfile, LibraryItem, LibraryItemType } from '../types/study';
import {
  downloadItemAsDocx,
  downloadItemAsPdf,
  downloadItemAsTxt,
  readStudyFile,
} from '../services/studyApi';
import { MarkdownView } from './MarkdownView';

interface LibraryViewProps {
  profile: LearnerProfile;
  items: LibraryItem[];
  onCreateItem: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateItem: (id: string, patch: Partial<Pick<LibraryItem, 'title' | 'isFavorite'>>) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  profile,
  items,
  onCreateItem,
  onUpdateItem,
  onDeleteItem,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'favorites' | LibraryItemType>('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const subjects = useMemo(
    () => Array.from(new Set(items.map((i) => i.subject).filter(Boolean))),
    [items],
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter === 'favorites' && !item.isFavorite) return false;
      if (typeFilter !== 'all' && typeFilter !== 'favorites' && item.itemType !== typeFilter) {
        return false;
      }
      if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.subject.toLowerCase().includes(q) ||
          item.contentMarkdown.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, typeFilter, subjectFilter, search]);

  const activeItem =
    filtered.find((i) => i.id === selectedId) || filtered[0] || null;

  const handleUploadDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const payload = await readStudyFile(file);
      const body =
        payload.textContent ||
        `Uploaded study file: ${file.name} (${payload.mimeType}). Use Smart Notes or Study Remix to extract interactive guides from PDFs.`;
      await onCreateItem({
        itemType: 'upload',
        title: file.name,
        subject: profile.subjects[0] || 'General',
        educationStage: profile.educationStage,
        summary: `Saved file (${payload.mimeType})`,
        contentMarkdown: body,
        isFavorite: false,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to save file.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            My Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Access your saved notes, flashcards, quizzes, viva sets, uploads, and Vibe Session
            recaps anytime.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl hover:bg-[#1752BA] cursor-pointer shadow-xs">
          <FilePlus2 className="w-4 h-4" />
          <span>Add Document</span>
          <input
            type="file"
            accept=".txt,.md,.csv,.pdf"
            onChange={handleUploadDocument}
            className="sr-only"
          />
        </label>
      </div>

      {uploadError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
          {uploadError}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, subjects, or recaps..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as 'all' | 'favorites' | LibraryItemType)
          }
          className="px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
        >
          <option value="all">All Formats</option>
          <option value="favorites">Favourites</option>
          <option value="notes">Smart Notes</option>
          <option value="flashcards">Flashcards &amp; Remix</option>
          <option value="quiz">Quizzes</option>
          <option value="viva">Viva Sets</option>
          <option value="recap">Session Recaps</option>
          <option value="upload">Uploads</option>
          <option value="shared">Shared Materials</option>
        </select>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
        >
          <option value="all">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>

      {/* Two-Column Library View */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-8 text-center">
              <BookOpen className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
              <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                No matching materials found
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Generate Smart Notes, Remix a PDF, or finish a Vibe Together session to save items here.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const selected = activeItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  className={`border rounded-2xl p-4 transition-colors ${
                    selected
                      ? 'border-[#1D63DC] bg-blue-50/40 dark:bg-blue-950/30 dark:border-blue-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        {item.subject} · {item.itemType}
                      </p>
                      <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white mt-0.5">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </p>
                    </button>

                    <button
                      type="button"
                      aria-label={`Favorite ${item.title}`}
                      onClick={() => onUpdateItem(item.id, { isFavorite: !item.isFavorite })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          item.isFavorite ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden min-h-[420px]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1D63DC] via-[#0D9488] to-[#F59E0B]" />
          <div className="p-6">
          {!activeItem ? (
            <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
              Select an item from your library to read, rename, or download it.
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-200 dark:border-slate-700">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeItem.subject} · {activeItem.itemType} · {activeItem.educationStage}
                  </p>
                  {renamingId === activeItem.id ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (renameText.trim()) {
                          await onUpdateItem(activeItem.id, { title: renameText.trim() });
                        }
                        setRenamingId(null);
                      }}
                      className="flex items-center gap-2 mt-1"
                    >
                      <input
                        type="text"
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        className="flex-1 px-2.5 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1 bg-[#1D63DC] text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Save
                      </button>
                    </form>
                  ) : (
                    <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white mt-0.5">
                      {activeItem.title}
                    </h2>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(activeItem.id);
                      setRenameText(activeItem.title);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsPdf(activeItem)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsDocx(activeItem)}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadItemAsTxt(activeItem)}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    TXT
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${activeItem.title}`}
                    onClick={() => onDeleteItem(activeItem.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <MarkdownView content={activeItem.contentMarkdown} />
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
