import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyProgressAction,
  buildEducationLevelDirective,
  clampRoomDurationMinutes,
  formatSessionClock,
  generateDefaultUsername,
  generateFriendCode,
  generateRoomCode,
  getExpiryWarningState,
  getRecommendedTopicsForProfile,
  getRoomDurationOptions,
  gradeObjectiveQuestions,
  isMinorEducationStage,
  isValidUsername,
  normalizeUsername,
  sha256Hex,
  validateAvatarFileMeta,
} from './learningLogic';
import type { LearnerProfile, QuizQuestion } from '../types/study';

test('education level directive adapts to school vs working professional and supports optional subjects', () => {
  const young = buildEducationLevelDirective({
    educationCategory: 'school',
    educationStage: 'Classes 1–5',
    subjects: [],
  });
  const pro = buildEducationLevelDirective({
    educationCategory: 'other',
    educationStage: 'Working Professionals',
    streamOrCourse: 'System Architecture',
    subjects: [],
  });
  assert.match(young, /Primary school student/i);
  assert.match(pro, /Working professional/i);
  assert.equal(isMinorEducationStage('Classes 6–8'), true);
  assert.equal(isMinorEducationStage('Undergraduate'), false);

  const recs = getRecommendedTopicsForProfile({
    educationCategory: 'higher',
    educationStage: 'Undergraduate',
    subjects: [],
  });
  assert.equal(recs.length, 3);
  assert.ok(recs[0].subject.length > 0);
});

test('friend, room code, and username validators handle normalization safely', async () => {
  const friendCode = generateFriendCode('Aarav Sharma', 'uid_9921');
  const roomCode = generateRoomCode();
  assert.match(friendCode, /^[A-Z0-9\-]{4,24}$/);
  assert.match(roomCode, /^VIBE-[A-Z0-9]{6}$/);

  assert.equal(normalizeUsername('@Ananya Nair! '), 'ananya_nair');
  assert.equal(isValidUsername('ananya_nair'), true);
  assert.equal(isValidUsername('ab'), false);
  const generated = generateDefaultUsername('Ananya Nair', 'uid_4021');
  assert.equal(isValidUsername(generated), true);

  const hashA = await sha256Hex('user@example.com');
  const hashB = await sha256Hex('user@example.com');
  assert.equal(hashA.length, 64);
  assert.equal(hashA, hashB);
});

test('avatar metadata validator enforces supported formats and byte limits', () => {
  assert.equal(validateAvatarFileMeta('image/png', 1024 * 250), null);
  assert.equal(validateAvatarFileMeta('image/jpeg', 1024 * 500), null);
  assert.ok(validateAvatarFileMeta('image/gif', 1024) !== null);
  assert.ok(validateAvatarFileMeta('image/png', 6 * 1024 * 1024) !== null);
});

test('quiz grading computes score, weak topics, and revision suggestions accurately', () => {
  const questions: QuizQuestion[] = [
    {
      id: 'q1',
      type: 'mcq',
      question: 'Which organelle produces ATP?',
      options: ['Nucleus', 'Mitochondria', 'Golgi', 'Ribosome'],
      correctAnswer: 'Mitochondria',
      explanation: 'Mitochondria perform cellular respiration.',
      subtopic: 'Cell Organelles',
    },
    {
      id: 'q2',
      type: 'true_false',
      question: 'Osmosis requires ATP energy.',
      options: ['True', 'False'],
      correctAnswer: 'False',
      explanation: 'Osmosis is passive transport.',
      subtopic: 'Membrane Transport',
    },
  ];

  const evaluation = gradeObjectiveQuestions(questions, {
    q1: 'Mitochondria',
    q2: 'True',
  });

  assert.equal(evaluation.correctCount, 1);
  assert.equal(evaluation.scorePercent, 50);
  assert.deepEqual(evaluation.weakTopics, ['Membrane Transport']);
  assert.equal(evaluation.recommendedRevision.length, 1);
});

test('progress engine rewards consistency and effort with meaningful badges', () => {
  const baseProfile: LearnerProfile = {
    uid: 'user-1',
    displayName: 'Maya',
    username: 'maya_1001',
    friendCode: 'MAYA-1001',
    educationCategory: 'higher',
    educationStage: 'Undergraduate',
    streamOrCourse: 'Computer Science',
    boardOrSemester: 'Semester 4',
    subjects: ['Algorithms'],
    interests: ['AI'],
    isMinorSafeMode: false,
    xp: 0,
    streakDays: 3,
    dailyGoalMinutes: 20,
    dailyProgressMinutes: 10,
    completedTopics: 0,
    sessionsJoined: 0,
    badges: [],
  };

  const afterTeachBack = applyProgressAction(baseProfile, {
    type: 'teach_back',
    minutesSpent: 12,
  });

  assert.equal(afterTeachBack.xp, 50);
  assert.equal(afterTeachBack.dailyProgressMinutes, 22);
  assert.equal(afterTeachBack.completedTopics, 1);
  assert.ok(afterTeachBack.badges.includes('first_spark'));
  assert.ok(afterTeachBack.badges.includes('steady_vibe'));
  assert.ok(afterTeachBack.badges.includes('concept_teacher'));
});

test('vibe room duration helpers enforce 4h fallback limit vs 8h LiveKit limit and format clocks', () => {
  const fallbackOptions = getRoomDurationOptions(false);
  assert.deepEqual(
    fallbackOptions.map((o) => o.minutes),
    [60, 120, 240],
  );
  assert.equal(clampRoomDurationMinutes(480, false), 240);
  assert.equal(clampRoomDurationMinutes(120, false), 120);

  const livekitOptions = getRoomDurationOptions(true);
  assert.deepEqual(
    livekitOptions.map((o) => o.minutes),
    [60, 120, 240, 360, 480],
  );
  assert.equal(clampRoomDurationMinutes(480, true), 480);

  assert.equal(formatSessionClock(3665), '01:01:05');
  const warn = getExpiryWarningState(1000 + 240_000, 1000);
  assert.equal(warn.isWarning, true);
  assert.equal(warn.isExpired, false);
  const ok = getExpiryWarningState(1000 + 600_000, 1000);
  assert.equal(ok.isWarning, false);
  const expired = getExpiryWarningState(1000, 2000);
  assert.equal(expired.isExpired, true);
});

