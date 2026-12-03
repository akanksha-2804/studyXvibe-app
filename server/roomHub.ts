import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { AccessToken } from 'livekit-server-sdk';
import { WebSocketServer, type WebSocket } from 'ws';
import type {
  RoomCapabilities,
  RoomTokenPayload,
  SharedRoomMaterial,
  WhiteboardShape,
} from '../src/types/study.ts';
import {
  clampRoomDurationMinutes,
  EXTENDED_MAX_ROOM_MINUTES,
  FALLBACK_MAX_ROOM_MINUTES,
  getRoomDurationOptions,
} from '../src/utils/learningLogic.ts';

export interface RoomParticipant {
  uid: string;
  displayName: string;
  educationStage: string;
  isMinorSafeMode: boolean;
  micMuted: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
  joinedAt: string;
}

export interface RoomChatEntry {
  id: string;
  senderUid: string;
  senderName: string;
  kind: 'chat' | 'ai' | 'system';
  text: string;
  createdAt: string;
}

export interface LiveStudyRoom {
  roomCode: string;
  title: string;
  subject: string;
  ownerUid: string;
  ownerName: string;
  isPrivate: boolean;
  isLocked: boolean;
  durationMinutes: number;
  maxDurationMinutes: number;
  provider: 'livekit' | 'webrtc';
  startedAt: number;
  createdAt: string;
  endsAt: number;
  invitedUids: Set<string>;
  blockedUids: Set<string>;
  participants: Map<string, { info: RoomParticipant; ws: WebSocket }>;
  whiteboard: WhiteboardShape[];
  materials: SharedRoomMaterial[];
  messages: RoomChatEntry[];
  quizLog: string[];
}

const rooms = new Map<string, LiveStudyRoom>();
const EPHEMERAL_SIGNING_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.VIBE_TOKEN_SECRET?.trim() || EPHEMERAL_SIGNING_SECRET;
}

export function isLiveKitConfigured(): boolean {
  return Boolean(
    process.env.LIVEKIT_URL?.trim() &&
      process.env.LIVEKIT_API_KEY?.trim() &&
      process.env.LIVEKIT_API_SECRET?.trim(),
  );
}

export function getRoomCapabilities(): RoomCapabilities {
  const livekitEnabled = isLiveKitConfigured();
  return {
    provider: livekitEnabled ? 'livekit' : 'webrtc',
    livekitUrl: livekitEnabled ? process.env.LIVEKIT_URL!.trim() : undefined,
    maxDurationMinutes: livekitEnabled ? EXTENDED_MAX_ROOM_MINUTES : FALLBACK_MAX_ROOM_MINUTES,
    supportedDurations: getRoomDurationOptions(livekitEnabled),
    requiresLiveKitForExtendedDuration: !livekitEnabled,
    notice: livekitEnabled
      ? 'Extended SFU media server active — rooms support up to 8 hours (1h, 2h, 4h, 6h, 8h) with automatic token refresh.'
      : 'Built-in WebRTC study rooms support up to 4 hours (1h, 2h, 4h) reliably. Configure LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in Secrets to unlock 6h–8h SFU sessions.',
  };
}

function createSignedFallbackToken(roomCode: string, uid: string, expiresAt: number): string {
  const payload = Buffer.from(
    JSON.stringify({ roomCode, uid, exp: expiresAt, iat: Date.now() }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySignedFallbackToken(
  token: string,
  expectedRoomCode: string,
  expectedUid: string,
): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  const a = Buffer.from(sigB64);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      roomCode?: string;
      uid?: string;
      exp?: number;
    };
    return (
      parsed.roomCode === expectedRoomCode &&
      parsed.uid === expectedUid &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export async function issueRoomAccessToken(params: {
  roomCode: string;
  uid: string;
  displayName: string;
}): Promise<RoomTokenPayload> {
  const roomCode = params.roomCode.trim().toUpperCase();
  const expiresAt = Date.now() + 30 * 60 * 1000;

  if (isLiveKitConfigured()) {
    const at = new AccessToken(
      process.env.LIVEKIT_API_KEY!.trim(),
      process.env.LIVEKIT_API_SECRET!.trim(),
      {
        identity: params.uid,
        name: params.displayName.slice(0, 80),
        ttl: '30m',
      },
    );
    at.addGrant({
      roomJoin: true,
      room: roomCode,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });
    const jwt = await at.toJwt();
    return {
      provider: 'livekit',
      token: jwt,
      serverUrl: process.env.LIVEKIT_URL!.trim(),
      expiresAt,
      roomCode,
    };
  }

  return {
    provider: 'webrtc',
    token: createSignedFallbackToken(roomCode, params.uid, expiresAt),
    expiresAt,
    roomCode,
  };
}

export function createOrRegisterRoom(params: {
  roomCode: string;
  title: string;
  subject: string;
  ownerUid: string;
  ownerName: string;
  durationMinutes?: number;
  isPrivate?: boolean;
  invitedUids?: string[];
}): LiveStudyRoom {
  const existing = rooms.get(params.roomCode);
  if (existing) {
    if (params.invitedUids) {
      params.invitedUids.forEach((uid) => existing.invitedUids.add(uid));
    }
    return existing;
  }

  const livekitEnabled = isLiveKitConfigured();
  const maxDurationMinutes = livekitEnabled
    ? EXTENDED_MAX_ROOM_MINUTES
    : FALLBACK_MAX_ROOM_MINUTES;
  const duration = clampRoomDurationMinutes(Number(params.durationMinutes) || 60, livekitEnabled);
  const startedAt = Date.now();
  const room: LiveStudyRoom = {
    roomCode: params.roomCode,
    title: params.title.slice(0, 120),
    subject: params.subject.slice(0, 80),
    ownerUid: params.ownerUid,
    ownerName: params.ownerName.slice(0, 80),
    isPrivate: params.isPrivate ?? true,
    isLocked: false,
    durationMinutes: duration,
    maxDurationMinutes,
    provider: livekitEnabled ? 'livekit' : 'webrtc',
    startedAt,
    createdAt: new Date(startedAt).toISOString(),
    endsAt: startedAt + duration * 60 * 1000,
    invitedUids: new Set([params.ownerUid, ...(params.invitedUids ?? [])]),
    blockedUids: new Set(),
    participants: new Map(),
    whiteboard: [],
    materials: [],
    messages: [
      {
        id: `sys_${Date.now()}`,
        senderUid: 'system',
        senderName: 'studyXvibe',
        kind: 'system',
        text: `Welcome to "${params.title}". Share notes, collaborate on the whiteboard, or ask AI together.`,
        createdAt: new Date().toISOString(),
      },
    ],
    quizLog: [],
  };
  rooms.set(params.roomCode, room);
  return room;
}

export function getRoomMetadata(roomCode: string) {
  const room = rooms.get(roomCode);
  if (!room) return null;
  return {
    roomCode: room.roomCode,
    title: room.title,
    subject: room.subject,
    ownerUid: room.ownerUid,
    ownerName: room.ownerName,
    isPrivate: room.isPrivate,
    isLocked: room.isLocked,
    durationMinutes: room.durationMinutes,
    maxDurationMinutes: room.maxDurationMinutes,
    provider: room.provider,
    startedAt: room.startedAt,
    participantCount: room.participants.size,
    endsAt: room.endsAt,
  };
}

export function extendRoomSession(
  roomCode: string,
  ownerUid: string,
  addMinutes: number,
): {
  ok: boolean;
  error?: string;
  capped?: boolean;
  durationMinutes?: number;
  endsAt?: number;
  maxDurationMinutes?: number;
} {
  const room = rooms.get(roomCode);
  if (!room) return { ok: false, error: 'Study room not found.' };
  if (room.ownerUid !== ownerUid) {
    return { ok: false, error: 'Only the room owner can extend this session.' };
  }

  const increment = Math.min(120, Math.max(15, Number(addMinutes) || 30));
  const maxEndsAt = room.startedAt + room.maxDurationMinutes * 60 * 1000;
  const baseTime = Math.max(Date.now(), room.endsAt);
  const candidateEndsAt = baseTime + increment * 60 * 1000;
  const nextEndsAt = Math.min(maxEndsAt, candidateEndsAt);
  const capped = candidateEndsAt > maxEndsAt;

  if (nextEndsAt <= room.endsAt) {
    return {
      ok: false,
      capped: true,
      maxDurationMinutes: room.maxDurationMinutes,
      error: `This session has already reached the maximum duration of ${Math.round(room.maxDurationMinutes / 60)} hours.`,
    };
  }

  room.endsAt = nextEndsAt;
  room.durationMinutes = Math.round((room.endsAt - room.startedAt) / 60000);

  broadcastRoom(room, {
    type: 'room:extended',
    endsAt: room.endsAt,
    durationMinutes: room.durationMinutes,
    maxDurationMinutes: room.maxDurationMinutes,
    capped,
  });

  return {
    ok: true,
    capped,
    durationMinutes: room.durationMinutes,
    endsAt: room.endsAt,
    maxDurationMinutes: room.maxDurationMinutes,
  };
}

export function inviteUserToRoom(roomCode: string, ownerUid: string, targetUid: string): boolean {
  const room = rooms.get(roomCode);
  if (!room || room.ownerUid !== ownerUid) return false;
  room.invitedUids.add(targetUid);
  return true;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: LiveStudyRoom, payload: unknown, exceptUid?: string) {
  for (const [uid, peer] of room.participants.entries()) {
    if (exceptUid && uid === exceptUid) continue;
    sendJson(peer.ws, payload);
  }
}

function serializeRoomState(room: LiveStudyRoom) {
  return {
    roomCode: room.roomCode,
    title: room.title,
    subject: room.subject,
    ownerUid: room.ownerUid,
    ownerName: room.ownerName,
    isPrivate: room.isPrivate,
    isLocked: room.isLocked,
    durationMinutes: room.durationMinutes,
    maxDurationMinutes: room.maxDurationMinutes,
    provider: room.provider,
    startedAt: room.startedAt,
    endsAt: room.endsAt,
    participants: Array.from(room.participants.values()).map((p) => p.info),
    whiteboard: room.whiteboard,
    materials: room.materials,
    messages: room.messages.slice(-100),
    quizLog: room.quizLog,
  };
}

export function attachRoomWebSocketServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/rooms' });

  wss.on('connection', (ws) => {
    let activeRoomCode: string | null = null;
    let activeUid: string | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON message' });
        return;
      }

      const type = String(msg.type || '');

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', serverNow: Date.now() });
        return;
      }

      if (type === 'room:join') {
        const roomCode = String(msg.roomCode || '').trim().toUpperCase();
        const uid = String(msg.uid || '').trim();
        const displayName = String(msg.displayName || 'Learner').slice(0, 80);
        const educationStage = String(msg.educationStage || 'Learner').slice(0, 80);
        const isMinorSafeMode = Boolean(msg.isMinorSafeMode);
        const inviteAccess = Boolean(msg.hasInviteLink);

        if (!roomCode || !uid) {
          sendJson(ws, { type: 'error', message: 'Room code and user identity are required.' });
          return;
        }

        let room = rooms.get(roomCode);
        if (!room && msg.createIfMissing) {
          room = createOrRegisterRoom({
            roomCode,
            title: String(msg.title || 'Live Study Session'),
            subject: String(msg.subject || 'General Study'),
            ownerUid: uid,
            ownerName: displayName,
            durationMinutes: Number(msg.durationMinutes) || 45,
            isPrivate: msg.isPrivate !== false,
          });
        }

        if (!room) {
          sendJson(ws, {
            type: 'error',
            message: 'Room not found. Ask the room host to start the room or double-check your room code.',
          });
          return;
        }

        if (room.blockedUids.has(uid)) {
          sendJson(ws, {
            type: 'error',
            message: 'You do not have permission to join this study room.',
          });
          return;
        }

        if (room.isLocked && room.ownerUid !== uid) {
          sendJson(ws, {
            type: 'error',
            message: 'This study room is currently locked by the host.',
          });
          return;
        }

        if (room.isPrivate && room.ownerUid !== uid && !room.invitedUids.has(uid) && !inviteAccess) {
          sendJson(ws, {
            type: 'error',
            message: 'This is a private study room. Join via an invite link or ask the host for access.',
          });
          return;
        }

        if (inviteAccess) {
          room.invitedUids.add(uid);
        }

        activeRoomCode = roomCode;
        activeUid = uid;

        const participant: RoomParticipant = {
          uid,
          displayName,
          educationStage,
          isMinorSafeMode,
          micMuted: Boolean(msg.micMuted),
          videoEnabled: Boolean(msg.videoEnabled),
          screenSharing: false,
          joinedAt: new Date().toISOString(),
        };

        room.participants.set(uid, { info: participant, ws });
        sendJson(ws, { type: 'room:state', state: serializeRoomState(room) });
        broadcastRoom(room, { type: 'participant:joined', participant }, uid);
        return;
      }

      if (!activeRoomCode || !activeUid) {
        return;
      }

      const room = rooms.get(activeRoomCode);
      if (!room) return;

      if (type === 'media:status') {
        const peer = room.participants.get(activeUid);
        if (!peer) return;
        peer.info.micMuted = Boolean(msg.micMuted);
        peer.info.videoEnabled = Boolean(msg.videoEnabled);
        peer.info.screenSharing = Boolean(msg.screenSharing);
        broadcastRoom(room, { type: 'participant:updated', participant: peer.info }, activeUid);
        return;
      }

      if (type === 'rtc:signal') {
        const targetUid = String(msg.targetUid || '');
        const target = room.participants.get(targetUid);
        if (!target) return;
        sendJson(target.ws, {
          type: 'rtc:signal',
          fromUid: activeUid,
          signalType: msg.signalType,
          payload: msg.payload,
        });
        return;
      }

      if (type === 'wb:add') {
        const shape = msg.shape as WhiteboardShape | undefined;
        if (!shape || !shape.id) return;
        if (room.whiteboard.some((s) => s.id === shape.id)) return;
        if (room.whiteboard.length > 1500) {
          room.whiteboard.shift();
        }
        room.whiteboard.push({ ...shape, authorUid: activeUid });
        broadcastRoom(room, { type: 'wb:added', shape }, activeUid);
        return;
      }

      if (type === 'wb:undo') {
        const idx = [...room.whiteboard]
          .reverse()
          .findIndex((s) => s.authorUid === activeUid || room.ownerUid === activeUid);
        if (idx !== -1) {
          const targetIdx = room.whiteboard.length - 1 - idx;
          const [removed] = room.whiteboard.splice(targetIdx, 1);
          broadcastRoom(room, { type: 'wb:removed', id: removed.id });
        }
        return;
      }

      if (type === 'wb:clear') {
        room.whiteboard = [];
        broadcastRoom(room, { type: 'wb:cleared' });
        return;
      }

      if (type === 'material:share') {
        const mat = msg.material as Partial<SharedRoomMaterial> | undefined;
        if (!mat || !mat.title || !mat.contentText) return;
        const entry: SharedRoomMaterial = {
          id: mat.id || `mat_${Date.now()}`,
          title: String(mat.title).slice(0, 140),
          mimeType: String(mat.mimeType || 'text/plain'),
          contentText: String(mat.contentText).slice(0, 50000),
          sharedByUid: activeUid,
          sharedByName: room.participants.get(activeUid)?.info.displayName || 'Participant',
          allowDownload: mat.allowDownload !== false,
          createdAt: new Date().toISOString(),
        };
        if (!room.materials.some((m) => m.id === entry.id)) {
          room.materials.push(entry);
          broadcastRoom(room, { type: 'material:shared', material: entry });
        }
        return;
      }

      if (type === 'material:toggle-download') {
        const matId = String(msg.materialId || '');
        const found = room.materials.find((m) => m.id === matId);
        if (!found) return;
        if (found.sharedByUid !== activeUid && room.ownerUid !== activeUid) return;
        found.allowDownload = Boolean(msg.allowDownload);
        broadcastRoom(room, {
          type: 'material:updated',
          materialId: matId,
          allowDownload: found.allowDownload,
        });
        return;
      }

      if (type === 'chat:send') {
        const text = String(msg.text || '').trim().slice(0, 2000);
        if (!text) return;
        const kind = msg.kind === 'ai' ? 'ai' : 'chat';
        const senderName =
          kind === 'ai'
            ? 'Ask AI (Room)'
            : room.participants.get(activeUid)?.info.displayName || 'Participant';
        const entry: RoomChatEntry = {
          id: String(msg.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
          senderUid: kind === 'ai' ? 'ai' : activeUid,
          senderName,
          kind,
          text,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(entry);
        broadcastRoom(room, { type: 'chat:new', entry });
        return;
      }

      if (type === 'quiz:record') {
        const summary = String(msg.summary || '').slice(0, 400);
        if (summary) {
          room.quizLog.push(summary);
        }
        return;
      }

      if (type === 'room:lock') {
        if (room.ownerUid !== activeUid) return;
        room.isLocked = Boolean(msg.isLocked);
        broadcastRoom(room, { type: 'room:locked', isLocked: room.isLocked });
        return;
      }

      if (type === 'room:kick') {
        if (room.ownerUid !== activeUid) return;
        const targetUid = String(msg.targetUid || '');
        if (!targetUid || targetUid === activeUid) return;
        room.blockedUids.add(targetUid);
        const targetPeer = room.participants.get(targetUid);
        if (targetPeer) {
          sendJson(targetPeer.ws, {
            type: 'room:kicked',
            reason: 'The room host removed you from this study session.',
          });
          targetPeer.ws.close();
          room.participants.delete(targetUid);
        }
        broadcastRoom(room, { type: 'participant:left', uid: targetUid });
        return;
      }

      if (type === 'room:extend') {
        const res = extendRoomSession(activeRoomCode, activeUid, Number(msg.addMinutes) || 30);
        if (!res.ok) {
          sendJson(ws, { type: 'error', message: res.error || 'Unable to extend session.' });
        }
        return;
      }

      if (type === 'room:report') {
        const targetUid = String(msg.targetUid || '');
        const reason = String(msg.reason || 'Reported safety concern').slice(0, 200);
        if (!targetUid) return;
        const notice: RoomChatEntry = {
          id: `rep_${Date.now()}`,
          senderUid: 'system',
          senderName: 'Safety Shield',
          kind: 'system',
          text: `Safety note logged (${reason}). Room owner can lock the room or remove participants at any time.`,
          createdAt: new Date().toISOString(),
        };
        room.messages.push(notice);
        sendJson(ws, { type: 'chat:new', entry: notice });
      }
    });

    ws.on('close', () => {
      if (!activeRoomCode || !activeUid) return;
      const room = rooms.get(activeRoomCode);
      if (!room) return;
      const current = room.participants.get(activeUid);
      if (current && current.ws === ws) {
        room.participants.delete(activeUid);
        broadcastRoom(room, { type: 'participant:left', uid: activeUid });
      }
    });
  });
}
