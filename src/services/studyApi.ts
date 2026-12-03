import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import type {
  EducationConfig,
  ExplanationStyle,
  LibraryItem,
  NoteStyle,
  QuizQuestion,
  RoomCapabilities,
  RoomRecapResult,
  RoomTokenPayload,
  StudyRemixResult,
  TeachBackEvaluation,
  VivaEvaluation,
  VivaQuestionItem,
} from '../types/study';
import {
  formatLibraryItemAsText,
  MAX_AVATAR_DATA_URL_LENGTH,
  validateAvatarFileMeta,
} from '../utils/learningLogic';

export interface UploadedMaterialPayload {
  fileName?: string;
  mimeType?: string;
  base64Data?: string;
  textContent?: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function processAvatarFile(file: File): Promise<string> {
  const validationError = validateAvatarFileMeta(file.type, file.size);
  if (validationError) {
    throw new Error(validationError);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image file.'));
    el.src = dataUrl;
  });

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is unavailable in this browser.');
  }

  const minDim = Math.min(img.width, img.height);
  const sx = (img.width - minDim) / 2;
  const sy = (img.height - minDim) / 2;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

  let output = canvas.toDataURL('image/jpeg', 0.82);
  if (output.length > MAX_AVATAR_DATA_URL_LENGTH) {
    output = canvas.toDataURL('image/jpeg', 0.65);
  }
  if (output.length > MAX_AVATAR_DATA_URL_LENGTH) {
    throw new Error('Processed image is still too large. Please try a simpler image.');
  }
  return output;
}

export async function readStudyFile(file: File): Promise<UploadedMaterialPayload> {
  const maxBytes = 8 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Please choose a file smaller than 8 MB.');
  }
  const mime = file.type || 'text/plain';
  const lower = file.name.toLowerCase();

  if (
    mime.startsWith('text/') ||
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.csv')
  ) {
    const textContent = await file.text();
    return {
      fileName: file.name,
      mimeType: 'text/plain',
      textContent: textContent.slice(0, 45000),
    };
  }

  const buffer = await file.arrayBuffer();
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return {
    fileName: file.name,
    mimeType: mime === '' && lower.endsWith('.pdf') ? 'application/pdf' : mime,
    base64Data: btoa(binary),
  };
}

export const studyApi = {
  generateNotes(payload: {
    topic: string;
    subject: string;
    style: NoteStyle;
    educationProfile: Partial<EducationConfig>;
    material?: UploadedMaterialPayload;
  }) {
    return postJson<{ title: string; markdown: string; summary: string }>(
      '/api/ai/notes',
      payload,
    );
  },

  askTutor(payload: {
    question: string;
    style: ExplanationStyle;
    history: Array<{ role: 'user' | 'assistant'; text: string }>;
    educationProfile: Partial<EducationConfig>;
    material?: UploadedMaterialPayload;
  }) {
    return postJson<{ answer: string; followUps: string[] }>('/api/ai/ask', payload);
  },

  generateQuiz(payload: {
    subject: string;
    topic: string;
    difficulty: 'easy' | 'medium' | 'hard';
    questionCount: number;
    questionTypes: Array<'mcq' | 'true_false' | 'fill_blank' | 'short_answer'>;
    educationProfile: Partial<EducationConfig>;
    material?: UploadedMaterialPayload;
  }) {
    return postJson<{ title: string; questions: QuizQuestion[] }>('/api/ai/quiz', payload);
  },

  gradeShortAnswers(payload: {
    items: Array<{ question: string; expectedAnswer: string; userAnswer: string; subtopic: string }>;
    educationProfile: Partial<EducationConfig>;
  }) {
    return postJson<{ evaluations: Array<{ isCorrect: boolean; note: string }> }>(
      '/api/ai/quiz/grade-short',
      payload,
    );
  },

  startViva(payload: {
    subject: string;
    topic: string;
    difficulty: 'easy' | 'intermediate' | 'difficult' | 'mixed';
    count?: number;
    educationProfile: Partial<EducationConfig>;
  }) {
    return postJson<{ questions: VivaQuestionItem[] }>('/api/ai/viva/start', payload);
  },

  evaluateViva(payload: {
    question: string;
    suggestedAnswer: string;
    studentAnswer: string;
    educationProfile: Partial<EducationConfig>;
  }) {
    return postJson<VivaEvaluation>('/api/ai/viva/evaluate', payload);
  },

  generateRemix(payload: {
    title: string;
    subject: string;
    educationProfile: Partial<EducationConfig>;
    material?: UploadedMaterialPayload;
  }) {
    return postJson<StudyRemixResult>('/api/ai/remix', payload);
  },

  evaluateTeachBack(payload: {
    topic: string;
    subject: string;
    studentExplanation: string;
    educationProfile: Partial<EducationConfig>;
  }) {
    return postJson<TeachBackEvaluation>('/api/ai/teach-back', payload);
  },

  generateRoomRecap(payload: {
    roomTitle: string;
    subject: string;
    materialsShared: string[];
    questionsDiscussed: string[];
    quizSummary: string;
    educationProfile: Partial<EducationConfig>;
  }) {
    return postJson<RoomRecapResult>('/api/ai/recap', payload);
  },

  async getRoomCapabilities(): Promise<RoomCapabilities> {
    const res = await fetch('/api/rooms/capabilities');
    if (!res.ok) {
      throw new Error(`Failed to fetch room capabilities (${res.status})`);
    }
    return (await res.json()) as RoomCapabilities;
  },

  createServerRoom(payload: {
    roomCode: string;
    title: string;
    subject: string;
    ownerUid: string;
    ownerName: string;
    durationMinutes: number;
    isPrivate: boolean;
    invitedUids?: string[];
  }) {
    return postJson<{
      roomCode: string;
      title: string;
      subject: string;
      durationMinutes: number;
      maxDurationMinutes: number;
      provider: 'livekit' | 'webrtc';
      startedAt: number;
      endsAt: number;
      isPrivate: boolean;
    }>('/api/rooms/create', payload);
  },

  requestRoomToken(roomCode: string, payload: { uid: string; displayName: string }) {
    return postJson<RoomTokenPayload>(`/api/rooms/${encodeURIComponent(roomCode)}/token`, payload);
  },

  refreshRoomToken(roomCode: string, payload: { uid: string; displayName: string }) {
    return postJson<RoomTokenPayload>(
      `/api/rooms/${encodeURIComponent(roomCode)}/token/refresh`,
      payload,
    );
  },

  extendServerRoom(roomCode: string, payload: { ownerUid: string; addMinutes: number }) {
    return postJson<{
      ok: boolean;
      capped?: boolean;
      durationMinutes: number;
      endsAt: number;
      maxDurationMinutes: number;
    }>(`/api/rooms/${encodeURIComponent(roomCode)}/extend`, payload);
  },
};

export function downloadItemAsTxt(item: LibraryItem) {
  const content = formatLibraryItemAsText(item);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${item.title.replace(/[^a-z0-9\-_]+/gi, '_').toLowerCase()}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadItemAsDocx(item: LibraryItem) {
  const lines = item.contentMarkdown.replace(/\r\n/g, '\n').split('\n');
  const paragraphs: Paragraph[] = [
    new Paragraph({
      text: item.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `studyXvibe  |  Subject: ${item.subject}  |  Level: ${item.educationStage || 'General'}`,
          italics: true,
          color: '475569',
          size: 20,
        }),
      ],
      spacing: { after: 240 },
    }),
  ];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: '' }));
    } else if (trimmed.startsWith('### ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^###\s+/, '').replace(/[*_`]/g, ''),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 160, after: 80 },
        }),
      );
    } else if (trimmed.startsWith('## ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^##\s+/, '').replace(/[*_`]/g, ''),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        }),
      );
    } else if (trimmed.startsWith('# ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/^#\s+/, '').replace(/[*_`]/g, ''),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        }),
      );
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      paragraphs.push(
        new Paragraph({
          text: trimmed.slice(2).replace(/[*_`]/g, ''),
          bullet: { level: 0 },
          spacing: { after: 60 },
        }),
      );
    } else {
      paragraphs.push(
        new Paragraph({
          text: trimmed.replace(/[*_`]/g, ''),
          spacing: { after: 80 },
        }),
      );
    }
  }

  const doc = new Document({
    sections: [{ children: paragraphs }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${item.title.replace(/[^a-z0-9\-_]+/gi, '_').toLowerCase()}.docx`;
  link.click();
  URL.revokeObjectURL(url);
}

export const downloadItemAsDoc = downloadItemAsDocx;

export function downloadItemAsPdf(item: LibraryItem) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginX = 48;
  const maxWidth = 500;
  let y = 56;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 36, 66);
  const titleLines = doc.splitTextToSize(item.title, maxWidth) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 20 + 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 108, 128);
  doc.text(
    `studyXvibe  |  Subject: ${item.subject}  |  Level: ${item.educationStage || 'General'}`,
    marginX,
    y,
  );
  y += 18;
  doc.setDrawColor(220, 228, 236);
  doc.line(marginX, y, marginX + maxWidth, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(25, 42, 68);
  const cleanText = item.contentMarkdown.replace(/[#*`]/g, '');
  const lines = doc.splitTextToSize(cleanText, maxWidth) as string[];

  for (const line of lines) {
    if (y > 770) {
      doc.addPage();
      y = 56;
    }
    doc.text(line, marginX, y);
    y += 16;
  }

  doc.save(`${item.title.replace(/[^a-z0-9\-_]+/gi, '_').toLowerCase()}.pdf`);
}
