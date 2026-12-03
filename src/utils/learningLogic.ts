import type {
  EducationConfig,
  EducationStage,
  LearnerProfile,
  LibraryItem,
  QuizEvaluationResult,
  QuizQuestion,
} from '../types/study';

export const SCHOOL_STAGES: EducationStage[] = [
  'Classes 1–5',
  'Classes 6–8',
  'Classes 9–10',
  'Classes 11–12',
];

export const HIGHER_STAGES: EducationStage[] = ['Undergraduate', 'Postgraduate'];
export const OTHER_STAGES: EducationStage[] = ['Graduates', 'Working Professionals'];

export const MINOR_SAFE_STAGES: ReadonlySet<EducationStage> = new Set([
  'Classes 1–5',
  'Classes 6–8',
  'Classes 9–10',
  'Classes 11–12',
]);

export function isMinorEducationStage(stage: EducationStage): boolean {
  return MINOR_SAFE_STAGES.has(stage);
}

export function buildEducationLevelDirective(config: Partial<EducationConfig>): string {
  const stage = config.educationStage ?? 'Undergraduate';
  const course = config.streamOrCourse ? `, focus/stream: ${config.streamOrCourse}` : '';
  const board = config.boardOrSemester ? `, board/term: ${config.boardOrSemester}` : '';
  const subjects =
    config.subjects && config.subjects.length > 0
      ? `, subjects: ${config.subjects.join(', ')}`
      : '';

  if (stage === 'Classes 1–5') {
    return `Target learner: Primary school student (${stage}${board}${subjects}). Use warm, encouraging, playful everyday language, short clear sentences, relatable concrete examples (nature, games, daily life), and gentle step-by-step guidance.`;
  }
  if (stage === 'Classes 6–8') {
    return `Target learner: Middle school student (${stage}${board}${subjects}). Use clear, friendly explanations, relatable visual analogies, structured key terms, and moderate challenge without heavy jargon.`;
  }
  if (stage === 'Classes 9–10') {
    return `Target learner: High school student (${stage}${board}${subjects}). Balance intuitive clarity with accurate textbook terminology, crisp definitions, worked examples, and board-exam readiness.`;
  }
  if (stage === 'Classes 11–12') {
    return `Target learner: Senior secondary student (${stage}${course}${board}${subjects}). Use rigorous conceptual precision, structured derivations/frameworks, exam-oriented insights, and clear real-world applications.`;
  }
  if (stage === 'Undergraduate') {
    return `Target learner: Undergraduate university student (${stage}${course}${board}${subjects}). Use academic rigor, analytical depth, practical engineering/case applications, and structured synthesis.`;
  }
  if (stage === 'Postgraduate') {
    return `Target learner: Postgraduate scholar (${stage}${course}${board}${subjects}). Use graduate-level depth, theoretical nuance, critical evaluation, and research-grade precision.`;
  }
  if (stage === 'Graduates') {
    return `Target learner: Recent graduate (${course}${subjects}). Focus on bridging theory to applied mastery, interview readiness, and structured problem solving.`;
  }
  return `Target learner: Working professional (${course}${subjects}). Focus on concise, high-signal, practical industry applications, frameworks, and actionable skill mastery.`;
}

export function generateFriendCode(displayName: string, uidSeed = ''): string {
  const cleanPrefix = displayName
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'V');
  const suffixSource = uidSeed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix =
    suffixSource.length >= 4
      ? suffixSource.slice(-4)
      : Math.floor(1000 + Math.random() * 9000).toString();
  return `${cleanPrefix}-${suffix}`;
}

export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let partA = '';
  let partB = '';
  for (let i = 0; i < 3; i += 1) {
    partA += alphabet[Math.floor(Math.random() * alphabet.length)];
    partB += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `VIBE-${partA}${partB}`;
}

export const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);
export const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_AVATAR_DATA_URL_LENGTH = 50000;

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,24}$/.test(username);
}

export function generateDefaultUsername(displayName: string, uidSeed = ''): string {
  const base = normalizeUsername(displayName).slice(0, 16) || 'learner';
  const cleanSeed = uidSeed.toLowerCase().replace(/[^a-z0-9]/g, '').slice(-4) ||
    Math.floor(1000 + Math.random() * 9000).toString();
  const candidate = `${base}_${cleanSeed}`.slice(0, 24);
  return candidate.length >= 3 ? candidate : `vibe_${cleanSeed}`;
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function validateAvatarFileMeta(
  mimeType: string,
  sizeBytes: number,
): string | null {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mimeType)) {
    return 'Please select a PNG, JPG, or WebP image file.';
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_AVATAR_UPLOAD_BYTES) {
    return 'Please choose an image smaller than 5 MB.';
  }
  return null;
}

export function normalizeAnswerText(value: string): string {
  return value.trim().toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
}

export function gradeObjectiveQuestions(
  questions: QuizQuestion[],
  answers: Record<string, string>,
): QuizEvaluationResult {
  const results = questions.map((q) => {
    const userAnswer = (answers[q.id] ?? '').trim();
    const normalizedUser = normalizeAnswerText(userAnswer);
    const normalizedCorrect = normalizeAnswerText(q.correctAnswer);

    let isCorrect = false;
    if (q.type === 'mcq' || q.type === 'true_false') {
      isCorrect = normalizedUser.length > 0 && normalizedUser === normalizedCorrect;
    } else if (q.type === 'fill_blank') {
      isCorrect =
        normalizedUser.length > 0 &&
        (normalizedUser === normalizedCorrect ||
          normalizedCorrect.includes(normalizedUser) && normalizedUser.length >= 3);
    } else {
      // Short answer fallback heuristic when server evaluation wasn't already supplied
      const expectedTokens = normalizedCorrect
        .split(' ')
        .filter((token) => token.length > 3);
      const hits = expectedTokens.filter((token) => normalizedUser.includes(token));
      isCorrect =
        expectedTokens.length > 0
          ? hits.length / expectedTokens.length >= 0.45
          : normalizedUser.length >= 6;
    }

    return {
      questionId: q.id,
      isCorrect,
      userAnswer,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      subtopic: q.subtopic || 'Core Concepts',
    };
  });

  const correctCount = results.filter((r) => r.isCorrect).length;
  const totalQuestions = Math.max(1, questions.length);
  const scorePercent = Math.round((correctCount / totalQuestions) * 100);

  const weakMap = new Map<string, number>();
  for (const r of results) {
    if (!r.isCorrect) {
      weakMap.set(r.subtopic, (weakMap.get(r.subtopic) ?? 0) + 1);
    }
  }
  const weakTopics = Array.from(weakMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([topic]) => topic);

  const recommendedRevision =
    weakTopics.length > 0
      ? weakTopics.map((topic) => `Review key principles and practice examples in ${topic}`)
      : ['Great mastery — try Teach-Back Mode to cement long-term recall'];

  return {
    totalQuestions: questions.length,
    correctCount,
    scorePercent,
    questionResults: results,
    weakTopics,
    recommendedRevision,
  };
}

export interface ProgressAction {
  type: 'notes' | 'ask' | 'quiz' | 'viva' | 'remix' | 'teach_back' | 'session';
  minutesSpent?: number;
  improvedPrevious?: boolean;
}

export const BADGE_CATALOG: Record<
  string,
  { title: string; description: string; criterion: string }
> = {
  first_spark: {
    title: 'First Spark',
    description: 'Completed your first AI study activity on studyXvibe.',
    criterion: 'Complete 1 study tool activity',
  },
  steady_vibe: {
    title: 'Steady Vibe',
    description: 'Reached your daily learning goal with consistent effort.',
    criterion: 'Hit 100% of daily learning minutes',
  },
  concept_teacher: {
    title: 'Concept Teacher',
    description: 'Explained a concept in your own words in Teach-Back Mode.',
    criterion: 'Complete a Teach-Back session',
  },
  remix_creator: {
    title: 'Remix Creator',
    description: 'Transformed one topic or document into multi-format study aids.',
    criterion: 'Run Study Remix',
  },
  vibe_collaborator: {
    title: 'Vibe Collaborator',
    description: 'Studied together in a live collaborative Vibe Together room.',
    criterion: 'Join or host a study room',
  },
  growth_mindset: {
    title: 'Growth Mindset',
    description: 'Showed measurable improvement across practice quizzes or viva prep.',
    criterion: 'Improve on a quiz or complete 5 topics',
  },
};

export function applyProgressAction(
  profile: LearnerProfile,
  action: ProgressAction,
): LearnerProfile {
  const xpMap: Record<ProgressAction['type'], number> = {
    notes: 25,
    ask: 15,
    quiz: 40,
    viva: 35,
    remix: 45,
    teach_back: 50,
    session: 60,
  };
  const minuteMap: Record<ProgressAction['type'], number> = {
    notes: 8,
    ask: 5,
    quiz: 12,
    viva: 10,
    remix: 10,
    teach_back: 12,
    session: 20,
  };

  const addedXp = xpMap[action.type];
  const addedMinutes = action.minutesSpent ?? minuteMap[action.type];
  const nextProgressMinutes = profile.dailyProgressMinutes + addedMinutes;
  const nextCompletedTopics =
    action.type === 'notes' ||
    action.type === 'quiz' ||
    action.type === 'remix' ||
    action.type === 'teach_back'
      ? profile.completedTopics + 1
      : profile.completedTopics;
  const nextSessionsJoined =
    action.type === 'session' ? profile.sessionsJoined + 1 : profile.sessionsJoined;

  const badgeSet = new Set(profile.badges);
  badgeSet.add('first_spark');
  if (nextProgressMinutes >= profile.dailyGoalMinutes) {
    badgeSet.add('steady_vibe');
  }
  if (action.type === 'teach_back') {
    badgeSet.add('concept_teacher');
  }
  if (action.type === 'remix') {
    badgeSet.add('remix_creator');
  }
  if (action.type === 'session') {
    badgeSet.add('vibe_collaborator');
  }
  if (action.improvedPrevious || nextCompletedTopics >= 5) {
    badgeSet.add('growth_mindset');
  }

  return {
    ...profile,
    xp: profile.xp + addedXp,
    dailyProgressMinutes: nextProgressMinutes,
    completedTopics: nextCompletedTopics,
    sessionsJoined: nextSessionsJoined,
    badges: Array.from(badgeSet),
    updatedAt: new Date().toISOString(),
  };
}

export function formatLibraryItemAsText(item: LibraryItem): string {
  const cleanBody = item.contentMarkdown.replace(/\r\n/g, '\n').trim();
  return [
    `studyXvibe — Personal Study Library`,
    `Title: ${item.title}`,
    `Subject: ${item.subject}`,
    `Format: ${item.itemType.toUpperCase()}`,
    `Level: ${item.educationStage || 'General'}`,
    `Updated: ${new Date(item.updatedAt).toLocaleString()}`,
    `------------------------------------------------------------`,
    cleanBody,
    ``,
  ].join('\n');
}

export function getRecommendedTopicsForProfile(
  config: Partial<EducationConfig>,
): Array<{ title: string; subject: string; reason: string; suggestedTool: 'notes' | 'quiz' | 'remix' | 'teach_back' }> {
  const stage = config.educationStage ?? 'Undergraduate';
  const primarySubject = config.subjects?.[0] || config.streamOrCourse || 'Core Studies';
  const secondarySubject = config.subjects?.[1] || config.interests?.[0] || 'Critical Thinking';

  if (stage === 'Classes 1–5') {
    return [
      {
        title: 'How Plants Make Food (Photosynthesis)',
        subject: primarySubject,
        reason: 'Visual story explanation tailored for young explorers',
        suggestedTool: 'notes',
      },
      {
        title: 'Fractions in Everyday Pizza Slices',
        subject: 'Mathematics',
        reason: 'Fun hands-on quiz with friendly hints',
        suggestedTool: 'quiz',
      },
      {
        title: 'Explain the Water Cycle in Your Words',
        subject: 'Science',
        reason: 'Build confidence with Teach-Back Mode',
        suggestedTool: 'teach_back',
      },
    ];
  }

  if (stage === 'Classes 6–8' || stage === 'Classes 9–10') {
    return [
      {
        title: `Key Formulas & Concepts in ${primarySubject}`,
        subject: primarySubject,
        reason: `Structured for ${stage} clarity and quick revision`,
        suggestedTool: 'notes',
      },
      {
        title: `${secondarySubject} Concept Mastery Check`,
        subject: secondarySubject,
        reason: 'Mixed MCQ and short-answer diagnostic',
        suggestedTool: 'quiz',
      },
      {
        title: `Turn Your ${primarySubject} Chapter into Flashcards`,
        subject: primarySubject,
        reason: 'One-click Study Remix pack',
        suggestedTool: 'remix',
      },
    ];
  }

  if (stage === 'Working Professionals' || stage === 'Graduates') {
    return [
      {
        title: `Applied Frameworks in ${primarySubject}`,
        subject: primarySubject,
        reason: 'High-signal executive brief and practical examples',
        suggestedTool: 'notes',
      },
      {
        title: `Teach Back a ${secondarySubject} Case Study`,
        subject: secondarySubject,
        reason: 'Sharpen clarity before team reviews or interviews',
        suggestedTool: 'teach_back',
      },
      {
        title: `Rapid Skill Check: ${primarySubject}`,
        subject: primarySubject,
        reason: 'Scenario-based quiz with targeted takeaways',
        suggestedTool: 'quiz',
      },
    ];
  }

  return [
    {
      title: `Deep-Dive Revision Sheet: ${primarySubject}`,
      subject: primarySubject,
      reason: `Calibrated for ${stage} depth`,
      suggestedTool: 'notes',
    },
    {
      title: `Remix Lecture Notes into Viva & Quiz Prep`,
      subject: secondarySubject,
      reason: 'Generate flashcards, MCQs, and summary together',
      suggestedTool: 'remix',
    },
    {
      title: `Explain ${primarySubject} Core Mechanisms`,
      subject: primarySubject,
      reason: 'Verify true understanding before exams',
      suggestedTool: 'teach_back',
    },
  ];
}

export const FALLBACK_MAX_ROOM_MINUTES = 240;
export const EXTENDED_MAX_ROOM_MINUTES = 480;
export const EXPIRY_WARNING_THRESHOLD_SECONDS = 300;

export function getRoomDurationOptions(livekitEnabled: boolean): Array<{ minutes: number; label: string }> {
  const base = [
    { minutes: 60, label: '1 hour' },
    { minutes: 120, label: '2 hours' },
    { minutes: 240, label: '4 hours' },
  ];
  if (livekitEnabled) {
    return [
      ...base,
      { minutes: 360, label: '6 hours' },
      { minutes: 480, label: '8 hours' },
    ];
  }
  return base;
}

export function clampRoomDurationMinutes(requestedMinutes: number, livekitEnabled: boolean): number {
  const maxMinutes = livekitEnabled ? EXTENDED_MAX_ROOM_MINUTES : FALLBACK_MAX_ROOM_MINUTES;
  const numeric = Number(requestedMinutes);
  if (!Number.isFinite(numeric) || numeric <= 0) return 60;
  return Math.min(maxMinutes, Math.max(15, Math.round(numeric)));
}

export function formatSessionClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getExpiryWarningState(
  endsAtMs: number,
  nowMs = Date.now(),
): { remainingSeconds: number; isWarning: boolean; isExpired: boolean } {
  const remainingSeconds = Math.max(0, Math.floor((endsAtMs - nowMs) / 1000));
  return {
    remainingSeconds,
    isWarning: remainingSeconds > 0 && remainingSeconds <= EXPIRY_WARNING_THRESHOLD_SECONDS,
    isExpired: remainingSeconds === 0,
  };
}

