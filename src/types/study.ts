export type EducationCategory = 'school' | 'higher' | 'other';

export type EducationStage =
  | 'Classes 1–5'
  | 'Classes 6–8'
  | 'Classes 9–10'
  | 'Classes 11–12'
  | 'Undergraduate'
  | 'Postgraduate'
  | 'Graduates'
  | 'Working Professionals';

export type SchoolStream = 'Science' | 'Commerce' | 'Arts/Humanities';

export interface EducationConfig {
  educationCategory: EducationCategory;
  educationStage: EducationStage;
  streamOrCourse: string;
  boardOrSemester: string;
  subjects: string[];
  interests: string[];
  isMinorSafeMode: boolean;
}

export type ThemeMode = 'light' | 'dark';

export interface LearnerProfile extends EducationConfig {
  uid: string;
  displayName: string;
  username: string;
  email?: string;
  photoUrl?: string;
  themeMode?: ThemeMode;
  friendCode: string;
  xp: number;
  streakDays: number;
  dailyGoalMinutes: number;
  dailyProgressMinutes: number;
  completedTopics: number;
  sessionsJoined: number;
  badges: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserLookupProfile {
  uid: string;
  username: string;
  friendCode: string;
  displayName: string;
  educationStage: string;
  photoUrl?: string;
  isMinorSafeMode: boolean;
}

export type LibraryItemType =
  | 'notes'
  | 'upload'
  | 'flashcards'
  | 'quiz'
  | 'viva'
  | 'recap'
  | 'shared';

export interface LibraryItem {
  id: string;
  ownerId: string;
  itemType: LibraryItemType;
  title: string;
  subject: string;
  educationStage: string;
  summary: string;
  contentMarkdown: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoteStyle = 'short' | 'detailed' | 'revision' | 'exam' | 'last_minute';

export type ExplanationStyle =
  | 'simple'
  | 'detailed'
  | 'example'
  | 'story'
  | 'exam';

export type QuizQuestionType = 'mcq' | 'true_false' | 'fill_blank' | 'short_answer';

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  subtopic: string;
}

export interface QuizEvaluationResult {
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  questionResults: Array<{
    questionId: string;
    isCorrect: boolean;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
    subtopic: string;
    aiNote?: string;
  }>;
  weakTopics: string[];
  recommendedRevision: string[];
}

export interface VivaQuestionItem {
  id: string;
  difficulty: 'easy' | 'intermediate' | 'difficult';
  question: string;
  suggestedAnswer: string;
  keyPoints: string[];
}

export interface VivaEvaluation {
  clarityRating: 'Developing' | 'Good' | 'Strong';
  scoreOutOf10: number;
  strengths: string[];
  missingConcepts: string[];
  improvements: string[];
  feedback: string;
  followUpQuestion: string;
}

export interface StudyRemixResult {
  sourceTitle: string;
  subject: string;
  structuredNotes: string;
  flashcards: Array<{ front: string; back: string; hint: string }>;
  mcqs: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  revisionSheet: string[];
  importantQuestions: Array<{ question: string; answer: string }>;
  quickSummary: string;
  conceptExplanations: Array<{ concept: string; explanation: string }>;
}

export interface TeachBackEvaluation {
  clarityScore: number;
  understoodCorrectly: string[];
  missingOrIncorrect: string[];
  constructiveFeedback: string;
  suggestedRevision: string[];
}

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  fromName: string;
  fromUsername?: string;
  fromPhotoUrl?: string;
  fromCode: string;
  toUid: string;
  toName: string;
  toUsername?: string;
  toPhotoUrl?: string;
  toCode: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  updatedAt: string;
}

export interface StudyChallenge {
  id: string;
  creatorId: string;
  creatorName: string;
  opponentId?: string;
  opponentName?: string;
  subject: string;
  topic: string;
  creatorScore: number;
  opponentScore?: number;
  totalQuestions: number;
  status: 'open' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface RoomDurationOption {
  minutes: number;
  label: string;
}

export interface RoomCapabilities {
  provider: 'livekit' | 'webrtc';
  livekitUrl?: string;
  maxDurationMinutes: number;
  supportedDurations: RoomDurationOption[];
  requiresLiveKitForExtendedDuration: boolean;
  notice: string;
}

export interface RoomTokenPayload {
  provider: 'livekit' | 'webrtc';
  token: string;
  serverUrl?: string;
  expiresAt: number;
  roomCode: string;
}

export interface StudyRoomSummary {
  id: string;
  roomCode: string;
  ownerId: string;
  ownerName: string;
  title: string;
  subject: string;
  durationMinutes: number;
  isPrivate: boolean;
  allowedUids: string[];
  status: 'active' | 'ended';
  createdAt: string;
  updatedAt: string;
}

export interface WhiteboardShape {
  id: string;
  tool: 'pen' | 'highlighter' | 'rect' | 'circle' | 'line' | 'text' | 'eraser';
  color: string;
  lineWidth: number;
  points?: Array<{ x: number; y: number }>;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  text?: string;
  authorUid: string;
  authorName: string;
}

export interface SharedRoomMaterial {
  id: string;
  title: string;
  mimeType: string;
  contentText: string;
  sharedByUid: string;
  sharedByName: string;
  allowDownload: boolean;
  createdAt: string;
}

export interface RoomRecapResult {
  title: string;
  topicsCovered: string[];
  materialsShared: string[];
  questionsDiscussed: string[];
  quizSummary: string;
  pendingQuestions: string[];
  suggestedRevisionTasks: string[];
  recapMarkdown: string;
}
