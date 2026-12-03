import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  askAiTutor,
  evaluateTeachBack,
  evaluateVivaResponse,
  formatGeminiApiError,
  generateRoomRecap,
  generateSmartNotes,
  generateSmartQuiz,
  generateStudyRemix,
  generateVivaQuestions,
  gradeShortQuizAnswers,
} from './server/geminiService.ts';
import {
  attachRoomWebSocketServer,
  createOrRegisterRoom,
  extendRoomSession,
  getRoomCapabilities,
  getRoomMetadata,
  inviteUserToRoom,
  issueRoomAccessToken,
} from './server/roomHub.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check endpoint for Cloud Run
  app.get('/api/health', (_req, res) => {
    const roomCapabilities = getRoomCapabilities();
    res.json({
      ok: true,
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      ),
      livekitConfigured: roomCapabilities.provider === 'livekit',
      maxRoomDurationMinutes: roomCapabilities.maxDurationMinutes,
    });
  });

  // --- Gemini AI Learning Routes ---
  app.post('/api/ai/notes', async (req, res) => {
    try {
      const result = await generateSmartNotes(req.body);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/ask', async (req, res) => {
    try {
      if (!req.body?.question || typeof req.body.question !== 'string') {
        res.status(400).json({ error: 'Please enter a question to ask your AI tutor.' });
        return;
      }
      const result = await askAiTutor(req.body);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/quiz', async (req, res) => {
    try {
      const result = await generateSmartQuiz(req.body);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/quiz/grade-short', async (req, res) => {
    try {
      const result = await gradeShortQuizAnswers(req.body);
      res.json({ evaluations: result });
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/viva/start', async (req, res) => {
    try {
      const questions = await generateVivaQuestions(req.body);
      res.json({ questions });
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/viva/evaluate', async (req, res) => {
    try {
      const evaluation = await evaluateVivaResponse(req.body);
      res.json(evaluation);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/remix', async (req, res) => {
    try {
      const result = await generateStudyRemix(req.body);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/teach-back', async (req, res) => {
    try {
      if (!req.body?.studentExplanation || !req.body?.topic) {
        res.status(400).json({ error: 'Please provide both a topic and your explanation.' });
        return;
      }
      const evaluation = await evaluateTeachBack(req.body);
      res.json(evaluation);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/recap', async (req, res) => {
    try {
      const recap = await generateRoomRecap(req.body);
      res.json(recap);
    } catch (err) {
      const formatted = formatGeminiApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // --- Vibe Together Room REST Endpoints ---
  app.get('/api/rooms/capabilities', (_req, res) => {
    res.json(getRoomCapabilities());
  });

  app.post('/api/rooms/create', (req, res) => {
    const { roomCode, title, subject, ownerUid, ownerName, durationMinutes, isPrivate, invitedUids } =
      req.body ?? {};
    if (!roomCode || !title || !ownerUid) {
      res.status(400).json({ error: 'roomCode, title, and ownerUid are required.' });
      return;
    }
    const room = createOrRegisterRoom({
      roomCode: String(roomCode).toUpperCase(),
      title: String(title),
      subject: String(subject || 'General Study'),
      ownerUid: String(ownerUid),
      ownerName: String(ownerName || 'Host'),
      durationMinutes: Number(durationMinutes) || 60,
      isPrivate: isPrivate !== false,
      invitedUids: Array.isArray(invitedUids) ? invitedUids : [],
    });
    res.json({
      roomCode: room.roomCode,
      title: room.title,
      subject: room.subject,
      durationMinutes: room.durationMinutes,
      maxDurationMinutes: room.maxDurationMinutes,
      provider: room.provider,
      startedAt: room.startedAt,
      endsAt: room.endsAt,
      isPrivate: room.isPrivate,
    });
  });

  app.post('/api/rooms/:roomCode/token', async (req, res) => {
    const roomCode = String(req.params.roomCode || '').trim().toUpperCase();
    const { uid, displayName } = req.body ?? {};
    if (!roomCode || !uid) {
      res.status(400).json({ error: 'roomCode and uid are required to issue a room token.' });
      return;
    }
    try {
      const payload = await issueRoomAccessToken({
        roomCode,
        uid: String(uid),
        displayName: String(displayName || 'Learner'),
      });
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to issue room access token.',
      });
    }
  });

  app.post('/api/rooms/:roomCode/token/refresh', async (req, res) => {
    const roomCode = String(req.params.roomCode || '').trim().toUpperCase();
    const { uid, displayName } = req.body ?? {};
    if (!roomCode || !uid) {
      res.status(400).json({ error: 'roomCode and uid are required to refresh room token.' });
      return;
    }
    try {
      const payload = await issueRoomAccessToken({
        roomCode,
        uid: String(uid),
        displayName: String(displayName || 'Learner'),
      });
      res.json(payload);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to refresh room access token.',
      });
    }
  });

  app.post('/api/rooms/:roomCode/extend', (req, res) => {
    const roomCode = String(req.params.roomCode || '').trim().toUpperCase();
    const { ownerUid, addMinutes } = req.body ?? {};
    if (!roomCode || !ownerUid) {
      res.status(400).json({ error: 'roomCode and ownerUid are required.' });
      return;
    }
    const result = extendRoomSession(roomCode, String(ownerUid), Number(addMinutes) || 30);
    if (!result.ok) {
      res.status(result.capped ? 409 : 403).json({ error: result.error, capped: result.capped });
      return;
    }
    res.json(result);
  });

  app.get('/api/rooms/:roomCode', (req, res) => {
    const meta = getRoomMetadata(String(req.params.roomCode || '').toUpperCase());
    if (!meta) {
      res.status(404).json({ error: 'Study room not found.' });
      return;
    }
    res.json(meta);
  });

  app.post('/api/rooms/:roomCode/invite', (req, res) => {
    const { ownerUid, targetUid } = req.body ?? {};
    const ok = inviteUserToRoom(
      String(req.params.roomCode || '').toUpperCase(),
      String(ownerUid || ''),
      String(targetUid || ''),
    );
    if (!ok) {
      res.status(403).json({ error: 'Only the room owner can invite participants.' });
      return;
    }
    res.json({ ok: true });
  });

  const server = http.createServer(app);
  attachRoomWebSocketServer(server);

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`studyXvibe server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start studyXvibe server:', err);
  process.exit(1);
});
