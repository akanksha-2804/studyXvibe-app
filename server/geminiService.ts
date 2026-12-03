import { GoogleGenAI, Type } from '@google/genai';
import type {
  EducationConfig,
  ExplanationStyle,
  NoteStyle,
  QuizQuestion,
  RoomRecapResult,
  StudyRemixResult,
  TeachBackEvaluation,
  VivaEvaluation,
  VivaQuestionItem,
} from '../src/types/study.ts';
import { buildEducationLevelDirective } from '../src/utils/learningLogic.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const SECONDARY_MODEL = 'gemini-3.5-flash-lite';
const TERTIARY_MODEL = 'gemini-3.1-flash-lite';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getHttpStatusFromError(err: unknown): number {
  const anyErr = err as { status?: number; code?: number; message?: string };
  if (typeof anyErr?.status === 'number' && anyErr.status >= 400) return anyErr.status;
  const msg = anyErr?.message || '';
  if (msg.includes('"code":429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('"code":503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('"code":403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('"code":400') || msg.includes('API_KEY_INVALID')) return 400;
  return 500;
}

export function formatGeminiApiError(err: unknown): { status: number; message: string } {
  const status = getHttpStatusFromError(err);
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: rawMessage };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached for your current API key. Please wait a moment and try again, or select a billing-enabled key in Settings > Secrets.',
    };
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        'The Gemini AI service is experiencing temporary high demand. Please try again in a few seconds.',
    };
  }
  if (status === 403 || status === 400 || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status,
      message:
        'Unable to authenticate with the Gemini API. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: rawMessage.startsWith('{')
      ? 'AI generation encountered an upstream error. Please try again.'
      : rawMessage || 'AI generation failed. Please try again.',
  };
}

function safeJsonParse<T>(rawText: string | undefined, contextLabel: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error(`Gemini returned an empty response for ${contextLabel}. Please retry.`);
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    const startIdx =
      firstBrace === -1
        ? firstBracket
        : firstBracket === -1
        ? firstBrace
        : Math.min(firstBrace, firstBracket);
    if (startIdx >= 0) {
      const slice = cleaned.slice(startIdx);
      try {
        return JSON.parse(slice) as T;
      } catch {
        // Fall through
      }
    }
    throw new Error(`Unable to parse structured Gemini output for ${contextLabel}. Please retry.`);
  }
}

async function generateContentSafe(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
) {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: SECONDARY_MODEL, delayMs: 120 },
    { model: TERTIARY_MODEL, delayMs: 300 },
    { model: SECONDARY_MODEL, delayMs: 700 },
    { model: SECONDARY_MODEL, delayMs: 1400 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      return await ai.models.generateContent({
        model: attempt.model,
        ...params,
      });
    } catch (err) {
      lastError = err;
      const status = getHttpStatusFromError(err);
      if (status !== 429 && status !== 503 && status !== 404) {
        throw err;
      }
    }
  }
  throw lastError;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface UploadedMaterialInput {
  fileName?: string;
  mimeType?: string;
  base64Data?: string;
  textContent?: string;
}

function buildContentParts(promptText: string, material?: UploadedMaterialInput) {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (material?.base64Data && material.mimeType) {
    const allowedMime = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/webp',
      'text/plain',
      'text/markdown',
      'text/csv',
    ];
    if (allowedMime.includes(material.mimeType)) {
      parts.push({
        inlineData: {
          mimeType: material.mimeType,
          data: material.base64Data,
        },
      });
    }
  }
  if (material?.textContent && material.textContent.trim().length > 0) {
    parts.push({
      text: `Attached Study Material (${material.fileName || 'Document'}):\n${material.textContent.slice(0, 40000)}`,
    });
  }
  parts.push({ text: promptText });
  return { parts };
}

export async function generateSmartNotes(params: {
  topic: string;
  subject: string;
  style: NoteStyle;
  educationProfile?: Partial<EducationConfig>;
  material?: UploadedMaterialInput;
}): Promise<{ title: string; markdown: string; summary: string }> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const styleGuide: Record<NoteStyle, string> = {
    short: 'Create crisp, scannable short notes (concise bullet points, essential takeaways, under 450 words).',
    detailed: 'Create comprehensive, structured study notes with clear headings, sub-concepts, worked examples, and thorough explanations.',
    revision: 'Create active-recall revision notes highlighting high-yield concepts, memory hooks, comparisons, and quick self-check cues.',
    exam: 'Create exam-oriented study notes featuring model full-mark answers, scoring keywords, definitions, diagrams/steps described cleanly, and likely exam questions.',
    last_minute: 'Create a high-impact last-minute revision sheet with ultra-condensed formulas, key definitions, must-remember facts, and common pitfalls.',
  };

  const prompt = [
    `Topic: ${params.topic || 'Uploaded Study Material'}`,
    `Subject: ${params.subject || 'General'}`,
    `Format request: ${styleGuide[params.style]}`,
    `Include dedicated clearly formatted Markdown sections for:`,
    `- Overview`,
    `- Important Definitions`,
    `- Worked Examples & Key Points`,
    `- Exam-Ready Summary & Takeaways`,
    `- Quick Revision Checklist`,
    `Write clean Markdown without wrapping the whole output in a code fence.`,
  ].join('\n');

  const response = await generateContentSafe(ai, {
    contents: buildContentParts(prompt, params.material),
    config: {
      systemInstruction: `You are studyXvibe's Smart Notes Generator. ${levelDirective}`,
    },
  });

  const markdown = (response.text ?? '').trim();
  if (!markdown) {
    throw new Error('The AI model returned empty notes. Please refine your topic and try again.');
  }

  return {
    title: params.topic?.trim() || params.material?.fileName || 'Smart Study Notes',
    markdown,
    summary: markdown.replace(/[#*_`>-]/g, '').slice(0, 220).trim(),
  };
}

export async function askAiTutor(params: {
  question: string;
  style: ExplanationStyle;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  educationProfile?: Partial<EducationConfig>;
  material?: UploadedMaterialInput;
}): Promise<{ answer: string; followUps: string[] }> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const styleInstructions: Record<ExplanationStyle, string> = {
    simple: 'Explain in plain, crystal-clear everyday words with minimal jargon.',
    detailed: 'Give a thorough, step-by-step academic explanation covering underlying mechanisms.',
    example: 'Teach primarily through concrete real-life examples, analogies, and worked illustrations.',
    story: 'Explain through a memorable, engaging short story or narrative scenario.',
    exam: 'Give a crisp, exam-oriented structured answer with key scoring points, definitions, and likely pitfalls.',
  };

  // Build native multi-turn history excluding the trailing duplicate of the current question if sent
  const priorTurns = params.history
    .slice(-10)
    .filter((m, idx, arr) => !(idx === arr.length - 1 && m.role === 'user' && m.text.trim() === params.question.trim()))
    .map((m) => ({
      role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: m.text }],
    }));

  const currentParts = buildContentParts(
    `Student question: ${params.question}\nExplanation style requested: ${styleInstructions[params.style]}`,
    params.material,
  ).parts;

  const chatConfig = {
    systemInstruction: `You are Ask AI, studyXvibe's personal learning tutor. ${levelDirective} Answer accurately using conversation context and any attached study material. Return JSON with the markdown answer and 3 helpful follow-up questions the student could ask next.`,
    responseMimeType: 'application/json',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        answer: { type: Type.STRING, description: 'Markdown formatted tutor response' },
        followUps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 concise follow-up questions to deepen understanding',
        },
      },
      required: ['answer', 'followUps'],
    },
  };

  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: PRIMARY_MODEL, delayMs: 0 },
    { model: SECONDARY_MODEL, delayMs: 120 },
    { model: TERTIARY_MODEL, delayMs: 300 },
    { model: SECONDARY_MODEL, delayMs: 700 },
    { model: SECONDARY_MODEL, delayMs: 1400 },
  ];

  let responseText: string | undefined;
  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const chat = ai.chats.create({
        model: attempt.model,
        history: priorTurns,
        config: chatConfig,
      });
      const res = await chat.sendMessage({ message: currentParts });
      responseText = res.text;
      break;
    } catch (err) {
      lastError = err;
      const status = getHttpStatusFromError(err);
      if (status !== 429 && status !== 503 && status !== 404) {
        throw err;
      }
    }
  }

  if (responseText === undefined && lastError) {
    throw lastError;
  }

  const parsed = safeJsonParse<{
    answer?: string;
    followUps?: string[];
  }>(responseText, 'Ask AI Tutor');
  return {
    answer: parsed.answer?.trim() || 'Let us explore that step by step.',
    followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 3) : [],
  };
}

export async function generateSmartQuiz(params: {
  subject: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  questionTypes: Array<'mcq' | 'true_false' | 'fill_blank' | 'short_answer'>;
  educationProfile?: Partial<EducationConfig>;
  material?: UploadedMaterialInput;
}): Promise<{ title: string; questions: QuizQuestion[] }> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});
  const count = Math.min(15, Math.max(3, params.questionCount || 5));
  const questionTypes = Array.isArray(params.questionTypes) ? params.questionTypes : [];
  const typesList = questionTypes.length > 0 ? questionTypes.join(', ') : 'mcq, true_false';

  const prompt = [
    `Generate a ${count}-question practice quiz.`,
    `Subject: ${params.subject}`,
    `Topic: ${params.topic || 'Uploaded study notes'}`,
    `Difficulty: ${params.difficulty}`,
    `Include question types from: ${typesList}.`,
    `Rules:`,
    `- For "mcq", include 4 options and set correctAnswer to the exact text of the winning option.`,
    `- For "true_false", set options to ["True", "False"] and correctAnswer to "True" or "False".`,
    `- For "fill_blank", write a sentence with "_____" and set correctAnswer to the exact missing word/phrase.`,
    `- For "short_answer", omit options and provide a clear concise correctAnswer.`,
    `- Every question must include a subtopic label and a clear explanation.`,
  ].join('\n');

  const response = await generateContentSafe(ai, {
    contents: buildContentParts(prompt, params.material),
    config: {
      systemInstruction: `You are studyXvibe's Smart Quiz Generator. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: { type: Type.STRING },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
                subtopic: { type: Type.STRING },
              },
              required: ['id', 'type', 'question', 'correctAnswer', 'explanation', 'subtopic'],
            },
          },
        },
        required: ['title', 'questions'],
      },
    },
  });

  const parsed = safeJsonParse<{
    title?: string;
    questions?: QuizQuestion[];
  }>(response.text, 'Smart Quiz Generator');

  const normalized = (parsed.questions ?? []).map((q, idx) => ({
    ...q,
    id: q.id || `q_${idx + 1}`,
    type: (['mcq', 'true_false', 'fill_blank', 'short_answer'].includes(q.type)
      ? q.type
      : 'mcq') as QuizQuestion['type'],
  }));

  return {
    title: parsed.title || `${params.topic || params.subject} Quiz`,
    questions: normalized,
  };
}

export async function gradeShortQuizAnswers(params: {
  items: Array<{ question: string; expectedAnswer: string; userAnswer: string; subtopic: string }>;
  educationProfile?: Partial<EducationConfig>;
}): Promise<Array<{ isCorrect: boolean; note: string }>> {
  if (params.items.length === 0) return [];
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const response = await generateContentSafe(ai, {
    contents: `Evaluate these student short answers generously for conceptual accuracy.\n${JSON.stringify(params.items)}`,
    config: {
      systemInstruction: `You are an encouraging academic grader. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            isCorrect: { type: Type.BOOLEAN },
            note: { type: Type.STRING },
          },
          required: ['isCorrect', 'note'],
        },
      },
    },
  });

  return safeJsonParse<Array<{ isCorrect: boolean; note: string }>>(
    response.text,
    'Short Answer Grading',
  );
}

export async function generateVivaQuestions(params: {
  subject: string;
  topic: string;
  difficulty: 'easy' | 'intermediate' | 'difficult' | 'mixed';
  count?: number;
  educationProfile?: Partial<EducationConfig>;
}): Promise<VivaQuestionItem[]> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});
  const count = Math.min(8, Math.max(3, params.count ?? 5));

  const response = await generateContentSafe(ai, {
    contents: `Generate ${count} oral viva examination questions on Subject: "${params.subject}", Topic: "${params.topic}", Difficulty: "${params.difficulty}". Provide a suggested model answer and 3 key points examiners listen for.`,
    config: {
      systemInstruction: `You are an experienced viva examiner on studyXvibe. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            question: { type: Type.STRING },
            suggestedAnswer: { type: Type.STRING },
            keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['id', 'difficulty', 'question', 'suggestedAnswer', 'keyPoints'],
        },
      },
    },
  });

  const list = safeJsonParse<VivaQuestionItem[]>(response.text, 'Viva Question Set');
  return list.map((item, idx) => ({
    ...item,
    id: item.id || `viva_${idx + 1}`,
    difficulty: (['easy', 'intermediate', 'difficult'].includes(item.difficulty)
      ? item.difficulty
      : 'intermediate') as VivaQuestionItem['difficulty'],
  }));
}

export async function evaluateVivaResponse(params: {
  question: string;
  suggestedAnswer: string;
  studentAnswer: string;
  educationProfile?: Partial<EducationConfig>;
}): Promise<VivaEvaluation> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const response = await generateContentSafe(ai, {
    contents: `Viva question: ${params.question}\nModel reference answer: ${params.suggestedAnswer}\nStudent's spoken/written answer: ${params.studentAnswer}\nEvaluate the student's response, explicitly identify any missing concepts, offer constructive feedback, and ask a natural conversational follow-up probe.`,
    config: {
      systemInstruction: `You are a supportive mock viva examiner. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          clarityRating: { type: Type.STRING },
          scoreOutOf10: { type: Type.NUMBER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          feedback: { type: Type.STRING },
          followUpQuestion: { type: Type.STRING },
        },
        required: [
          'clarityRating',
          'scoreOutOf10',
          'strengths',
          'missingConcepts',
          'improvements',
          'feedback',
          'followUpQuestion',
        ],
      },
    },
  });

  const parsed = safeJsonParse<Partial<VivaEvaluation>>(response.text, 'Viva Response Evaluation');
  return {
    clarityRating: (['Developing', 'Good', 'Strong'].includes(parsed.clarityRating ?? '')
      ? parsed.clarityRating
      : 'Good') as VivaEvaluation['clarityRating'],
    scoreOutOf10: Math.min(10, Math.max(1, Math.round(parsed.scoreOutOf10 ?? 7))),
    strengths: parsed.strengths ?? [],
    missingConcepts: parsed.missingConcepts ?? [],
    improvements: parsed.improvements ?? [],
    feedback: parsed.feedback ?? '',
    followUpQuestion: parsed.followUpQuestion ?? '',
  };
}

export async function generateStudyRemix(params: {
  title: string;
  subject: string;
  educationProfile?: Partial<EducationConfig>;
  material?: UploadedMaterialInput;
}): Promise<StudyRemixResult> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const prompt = [
    `Remix this study material into 7 linked learning formats.`,
    `Title: ${params.title || params.material?.fileName || 'Study Material'}`,
    `Subject: ${params.subject || 'General'}`,
    `Produce:`,
    `1. structuredNotes (clean Markdown)`,
    `2. flashcards (5–6 cards with front, back, hint)`,
    `3. mcqs (4–5 questions with 4 options, 0-based correctIndex, explanation)`,
    `4. revisionSheet (5–7 high-yield bullet takeaways)`,
    `5. importantQuestions (4 exam/conceptual questions with answers)`,
    `6. quickSummary (3–4 sentence executive overview)`,
    `7. conceptExplanations (3–4 core concepts with crystal-clear explanations)`,
  ].join('\n');

  const response = await generateContentSafe(ai, {
    contents: buildContentParts(prompt, params.material),
    config: {
      systemInstruction: `You are studyXvibe's Study Remix Engine. Every output must stay faithfully linked to the uploaded/provided source material. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sourceTitle: { type: Type.STRING },
          subject: { type: Type.STRING },
          structuredNotes: { type: Type.STRING },
          flashcards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
              },
              required: ['front', 'back', 'hint'],
            },
          },
          mcqs: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
          revisionSheet: { type: Type.ARRAY, items: { type: Type.STRING } },
          importantQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                answer: { type: Type.STRING },
              },
              required: ['question', 'answer'],
            },
          },
          quickSummary: { type: Type.STRING },
          conceptExplanations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                concept: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['concept', 'explanation'],
            },
          },
        },
        required: [
          'sourceTitle',
          'subject',
          'structuredNotes',
          'flashcards',
          'mcqs',
          'revisionSheet',
          'importantQuestions',
          'quickSummary',
          'conceptExplanations',
        ],
      },
    },
  });

  return safeJsonParse<StudyRemixResult>(response.text, 'Study Remix');
}

export async function evaluateTeachBack(params: {
  topic: string;
  subject: string;
  studentExplanation: string;
  educationProfile?: Partial<EducationConfig>;
}): Promise<TeachBackEvaluation> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const prompt = [
    `Subject: ${params.subject}`,
    `Topic the student is teaching back: ${params.topic}`,
    `Student's own-words explanation:\n"""\n${params.studentExplanation}\n"""`,
    `Evaluate whether the student truly understands the concept rather than memorizing buzzwords.`,
    `Return clarityScore (0-100), understoodCorrectly, missingOrIncorrect, constructiveFeedback, and suggestedRevision.`,
  ].join('\n');

  const response = await generateContentSafe(ai, {
    contents: prompt,
    config: {
      systemInstruction: `You are studyXvibe's Teach-Back Coach (Feynman-method mentor). ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          clarityScore: { type: Type.INTEGER },
          understoodCorrectly: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingOrIncorrect: { type: Type.ARRAY, items: { type: Type.STRING } },
          constructiveFeedback: { type: Type.STRING },
          suggestedRevision: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'clarityScore',
          'understoodCorrectly',
          'missingOrIncorrect',
          'constructiveFeedback',
          'suggestedRevision',
        ],
      },
    },
  });

  return safeJsonParse<TeachBackEvaluation>(response.text, 'Teach-Back Evaluation');
}

export async function generateRoomRecap(params: {
  roomTitle: string;
  subject: string;
  materialsShared: string[];
  questionsDiscussed: string[];
  quizSummary: string;
  educationProfile?: Partial<EducationConfig>;
}): Promise<RoomRecapResult> {
  const ai = getAiClient();
  const levelDirective = buildEducationLevelDirective(params.educationProfile ?? {});

  const materialsShared = Array.isArray(params.materialsShared) ? params.materialsShared : [];
  const questionsDiscussed = Array.isArray(params.questionsDiscussed) ? params.questionsDiscussed : [];
  const prompt = [
    `Create a Vibe Session Recap for a collaborative study room.`,
    `Room Title: ${params.roomTitle || 'Collaborative Study Room'}`,
    `Subject: ${params.subject || 'General Study'}`,
    `Materials shared: ${materialsShared.join(', ') || 'None uploaded'}`,
    `Discussion & AI questions explored:\n${questionsDiscussed.join('\n') || 'General concept discussion'}`,
    `Quiz summary: ${params.quizSummary || 'No group quiz played'}`,
  ].join('\n');

  const response = await generateContentSafe(ai, {
    contents: prompt,
    config: {
      systemInstruction: `You synthesize collaborative study sessions into clear, actionable recaps without exposing private user data. ${levelDirective}`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          topicsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
          materialsShared: { type: Type.ARRAY, items: { type: Type.STRING } },
          questionsDiscussed: { type: Type.ARRAY, items: { type: Type.STRING } },
          quizSummary: { type: Type.STRING },
          pendingQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedRevisionTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
          recapMarkdown: { type: Type.STRING },
        },
        required: [
          'title',
          'topicsCovered',
          'materialsShared',
          'questionsDiscussed',
          'quizSummary',
          'pendingQuestions',
          'suggestedRevisionTasks',
          'recapMarkdown',
        ],
      },
    },
  });

  return safeJsonParse<RoomRecapResult>(response.text, 'Session Recap');
}
