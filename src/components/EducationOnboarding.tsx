import React, { useState } from 'react';
import { Briefcase, GraduationCap, School } from 'lucide-react';
import type {
  EducationCategory,
  EducationConfig,
  EducationStage,
  SchoolStream,
} from '../types/study';
import {
  HIGHER_STAGES,
  isMinorEducationStage,
  OTHER_STAGES,
  SCHOOL_STAGES,
} from '../utils/learningLogic';
import { BrandLogo } from './BrandLogo';
import { GlobalBrandStrip } from './GlobalBrandStrip';

interface EducationOnboardingProps {
  displayName: string;
  initialConfig?: Partial<EducationConfig>;
  isEditing?: boolean;
  onComplete: (config: EducationConfig & { dailyGoalMinutes: number }) => void;
  onCancel?: () => void;
}

const DEFAULT_SUBJECTS_BY_STAGE: Record<EducationStage, string[]> = {
  'Classes 1–5': ['Mathematics', 'Science', 'English', 'Environmental Studies'],
  'Classes 6–8': ['Mathematics', 'Science', 'Social Studies', 'English'],
  'Classes 9–10': ['Mathematics', 'Physics & Chemistry', 'Biology', 'Social Science'],
  'Classes 11–12': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Economics', 'Accountancy', 'History'],
  Undergraduate: ['Computer Science', 'Data Structures', 'Calculus', 'Economics', 'Biology'],
  Postgraduate: ['Research Methods', 'Machine Learning', 'Quantitative Analysis', 'Systems'],
  Graduates: ['Technical Interviews', 'System Design', 'Data Analytics', 'Communication'],
  'Working Professionals': ['AI & Productivity', 'Product Strategy', 'Cloud Architecture', 'Leadership'],
};

export const EducationOnboarding: React.FC<EducationOnboardingProps> = ({
  displayName,
  initialConfig,
  isEditing = false,
  onComplete,
  onCancel,
}) => {
  const [category, setCategory] = useState<EducationCategory>(
    initialConfig?.educationCategory ?? 'higher',
  );
  const [stage, setStage] = useState<EducationStage>(
    initialConfig?.educationStage ?? 'Undergraduate',
  );
  const [streamOrCourse, setStreamOrCourse] = useState(
    initialConfig?.streamOrCourse ?? '',
  );
  const [boardOrSemester, setBoardOrSemester] = useState(
    initialConfig?.boardOrSemester ?? '',
  );
  const [subjects, setSubjects] = useState<string[]>(
    initialConfig?.subjects ? initialConfig.subjects : [],
  );
  const [customSubject, setCustomSubject] = useState('');
  const [interestsInput, setInterestsInput] = useState(
    (initialConfig?.interests ?? ['Problem Solving', 'Visual Notes']).join(', '),
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(30);

  const handleCategoryChange = (nextCategory: EducationCategory) => {
    setCategory(nextCategory);
    const defaultStage =
      nextCategory === 'school'
        ? 'Classes 9–10'
        : nextCategory === 'higher'
        ? 'Undergraduate'
        : 'Working Professionals';
    setStage(defaultStage);
    setStreamOrCourse('');
    setBoardOrSemester('');
  };

  const handleStageSelect = (nextStage: EducationStage) => {
    setStage(nextStage);
  };

  const toggleSubject = (subject: string) => {
    setSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : prev.length < 10
        ? [...prev, subject]
        : prev,
    );
  };

  const addCustomSubject = () => {
    const trimmed = customSubject.trim();
    if (!trimmed) return;
    if (!subjects.includes(trimmed) && subjects.length < 10) {
      setSubjects((prev) => [...prev, trimmed]);
    }
    setCustomSubject('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedInterests = interestsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    onComplete({
      educationCategory: category,
      educationStage: stage,
      streamOrCourse: streamOrCourse.trim(),
      boardOrSemester: boardOrSemester.trim(),
      subjects,
      interests: parsedInterests,
      isMinorSafeMode: isMinorEducationStage(stage),
      dailyGoalMinutes,
    });
  };

  const schoolStreams: SchoolStream[] = ['Science', 'Commerce', 'Arts/Humanities'];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1526] flex flex-col">
      <GlobalBrandStrip compact />
      <div className="flex-1 py-8 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-3xl w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-10 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-6">
          <BrandLogo size="sm" />
          {isEditing && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F2442] dark:text-white mb-2">
          {isEditing
            ? 'Customize your learning profile'
            : `Welcome, ${displayName}! Tell us where you are in your journey.`}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-8">
          studyXvibe adapts explanations, vocabulary, examples, quiz difficulty, and recommendations
          to match your level.
        </p>

        <form onSubmit={handleSubmit} className="space-y-7">
          {/* Category Picker */}
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
              1. Education Track
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleCategoryChange('school')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  category === 'school'
                    ? 'border-[#1D63DC] bg-blue-50/70 dark:bg-blue-950/50'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <School className="w-5 h-5 text-[#1D63DC] mb-2" />
                <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                  School Education
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Classes 1–12</p>
              </button>

              <button
                type="button"
                onClick={() => handleCategoryChange('higher')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  category === 'higher'
                    ? 'border-[#1D63DC] bg-blue-50/70 dark:bg-blue-950/50'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <GraduationCap className="w-5 h-5 text-[#0D9488] mb-2" />
                <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                  Higher Education
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  UG &amp; Postgraduate
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleCategoryChange('other')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  category === 'other'
                    ? 'border-[#1D63DC] bg-blue-50/70 dark:bg-blue-950/50'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <Briefcase className="w-5 h-5 text-[#4B5D2A] dark:text-lime-300 mb-2" />
                <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                  Other
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Graduates &amp; Professionals
                </p>
              </button>
            </div>
          </div>

          {/* Stage Selector */}
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2.5">
              2. Select Level
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(category === 'school'
                ? SCHOOL_STAGES
                : category === 'higher'
                ? HIGHER_STAGES
                : OTHER_STAGES
              ).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleStageSelect(item)}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    stage === item
                      ? 'border-[#1D63DC] bg-[#1D63DC] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-slate-200 hover:border-slate-300'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Conditional Details */}
          <div className="grid sm:grid-cols-2 gap-4">
            {category === 'school' && (
              <>
                {stage === 'Classes 11–12' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Stream
                    </label>
                    <select
                      value={streamOrCourse || 'Science'}
                      onChange={(e) => setStreamOrCourse(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                    >
                      {schoolStreams.map((stream) => (
                        <option key={stream} value={stream}>
                          {stream}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Class / Grade
                    </label>
                    <input
                      type="text"
                      value={streamOrCourse}
                      onChange={(e) => setStreamOrCourse(e.target.value)}
                      placeholder="e.g., Grade 7 or Class 10"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Board (optional)
                  </label>
                  <input
                    type="text"
                    value={boardOrSemester}
                    onChange={(e) => setBoardOrSemester(e.target.value)}
                    placeholder="e.g., CBSE, ICSE, IB, State Board"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </>
            )}

            {category === 'higher' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Course / Degree
                  </label>
                  <input
                    type="text"
                    value={streamOrCourse}
                    onChange={(e) => setStreamOrCourse(e.target.value)}
                    placeholder="e.g., B.Tech Computer Science, MBA, B.Sc Biology"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Semester / Year
                  </label>
                  <input
                    type="text"
                    value={boardOrSemester}
                    onChange={(e) => setBoardOrSemester(e.target.value)}
                    placeholder="e.g., Semester 4 or 2nd Year"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </>
            )}

            {category === 'other' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Skill-Development Goal
                  </label>
                  <input
                    type="text"
                    value={streamOrCourse}
                    onChange={(e) => setStreamOrCourse(e.target.value)}
                    placeholder="e.g., Cloud Engineering, Data Analytics, Product Management"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    Current Focus
                  </label>
                  <input
                    type="text"
                    value={boardOrSemester}
                    onChange={(e) => setBoardOrSemester(e.target.value)}
                    placeholder="e.g., Certification Prep, Career Switch"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                  />
                </div>
              </>
            )}
          </div>

          {/* Optional Subjects / Skills */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                3. {category === 'other' ? 'Learning Topics & Skills' : 'Subjects'}{' '}
                <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
              </p>
              <span className="text-[11px] text-slate-400">
                Pick any or skip and update later
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {Array.from(
                new Set([...DEFAULT_SUBJECTS_BY_STAGE[stage], ...subjects]),
              ).map((subject) => {
                const active = subjects.includes(subject);
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => toggleSubject(subject)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0F2442] dark:bg-[#1D63DC] text-white border-[#0F2442] dark:border-[#1D63DC]'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {subject}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSubject();
                  }
                }}
                placeholder="Add another subject or skill..."
                className="flex-1 px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
              />
              <button
                type="button"
                onClick={addCustomSubject}
                className="px-4 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Learning Interests & Daily Goal */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Learning Interests (comma-separated, optional)
              </label>
              <input
                type="text"
                value={interestsInput}
                onChange={(e) => setInterestsInput(e.target.value)}
                placeholder="Visual diagrams, Quick quizzes, Group sprints"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                Daily Learning Goal
              </label>
              <select
                value={dailyGoalMinutes}
                onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
              >
                <option value={15}>15 minutes / day (Light)</option>
                <option value={30}>30 minutes / day (Steady)</option>
                <option value={45}>45 minutes / day (Focused)</option>
                <option value={60}>60 minutes / day (Deep Dive)</option>
              </select>
            </div>
          </div>

          {isMinorEducationStage(stage) && (
            <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs text-teal-900 dark:text-teal-200">
              Student Safety Mode is automatically active for school learners: study rooms are
              private by default, personal contact details stay hidden, and public ranking is turned
              off.
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 px-5 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] transition-colors cursor-pointer"
          >
            {isEditing ? 'Save Learning Preferences' : 'Enter My studyXvibe Space'}
          </button>
        </form>
      </div>
      </div>
    </div>
  );
};
