import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  Flag,
  Layers,
  Link2,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Plus,
  Send,
  Shield,
  Sparkles,
  Unlock,
  Upload,
  UserMinus,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import { Room, RoomEvent, type RemoteParticipant } from 'livekit-client';
import type {
  LearnerProfile,
  LibraryItem,
  RoomCapabilities,
  RoomRecapResult,
  RoomTokenPayload,
  SharedRoomMaterial,
  StudyRoomSummary,
  WhiteboardShape,
} from '../../types/study';
import {
  downloadItemAsDocx,
  downloadItemAsPdf,
  downloadItemAsTxt,
  readStudyFile,
  studyApi,
} from '../../services/studyApi';
import {
  clampRoomDurationMinutes,
  formatSessionClock,
  generateRoomCode,
  getExpiryWarningState,
  getRoomDurationOptions,
} from '../../utils/learningLogic';
import { MarkdownView } from '../MarkdownView';
import { UserAvatar } from '../UserAvatar';
import { CollaborativeWhiteboard } from './CollaborativeWhiteboard';

interface RoomParticipantState {
  uid: string;
  displayName: string;
  educationStage: string;
  isMinorSafeMode: boolean;
  micMuted: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
}

interface RoomChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  kind: 'chat' | 'ai' | 'system';
  text: string;
  createdAt: string;
}

interface VibeTogetherViewProps {
  profile: LearnerProfile;
  savedRooms: StudyRoomSummary[];
  initialJoinCode?: string | null;
  capabilities?: RoomCapabilities;
  onPersistRoom: (room: StudyRoomSummary) => Promise<void>;
  onSaveToLibrary: (item: Omit<LibraryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onProgress: (type: 'session') => void;
}

const RemoteVideoTile: React.FC<{
  stream: MediaStream;
  label: string;
}> = ({ stream, label }) => {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      aria-label={label}
      className="w-full h-full object-cover"
    />
  );
};

export const VibeTogetherView: React.FC<VibeTogetherViewProps> = ({
  profile,
  savedRooms,
  initialJoinCode,
  capabilities: propCapabilities,
  onPersistRoom,
  onSaveToLibrary,
  onProgress,
}) => {
  const [capabilities, setCapabilities] = useState<RoomCapabilities>(
    propCapabilities ?? {
      provider: 'webrtc',
      maxDurationMinutes: 240,
      supportedDurations: getRoomDurationOptions(false),
      requiresLiveKitForExtendedDuration: true,
      notice:
        'Built-in WebRTC study rooms support up to 4 hours (1h, 2h, 4h) reliably. Configure LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in Secrets to unlock 6h–8h SFU sessions.',
    },
  );

  // Lobby state
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState(profile.subjects[0] || 'General Study');
  const [newDuration, setNewDuration] = useState(60);
  const [newPrivate, setNewPrivate] = useState(true);
  const [joinInput, setJoinInput] = useState(initialJoinCode || '');
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  // Active Room state
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [roomMeta, setRoomMeta] = useState<{
    title: string;
    subject: string;
    ownerUid: string;
    ownerName: string;
    isPrivate: boolean;
    isLocked: boolean;
    startedAt: number;
    endsAt: number;
    durationMinutes: number;
    maxDurationMinutes: number;
    provider: 'livekit' | 'webrtc';
  } | null>(null);
  const [connectionState, setConnectionState] = useState<
    'disconnected' | 'connecting' | 'connected'
  >('disconnected');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomToken, setRoomToken] = useState<RoomTokenPayload | null>(null);
  const [participants, setParticipants] = useState<RoomParticipantState[]>([]);
  const [whiteboard, setWhiteboard] = useState<WhiteboardShape[]>([]);
  const [materials, setMaterials] = useState<SharedRoomMaterial[]>([]);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [quizLog, setQuizLog] = useState<string[]>([]);

  // Media / WebRTC & LiveKit SFU state
  const [micMuted, setMicMuted] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [mediaWarning, setMediaWarning] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  // In-room Workspace Tabs & AI
  const [workspaceTab, setWorkspaceTab] = useState<'whiteboard' | 'materials' | 'ai'>('whiteboard');
  const [chatInput, setChatInput] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [roomQuiz, setRoomQuiz] = useState<
    Array<{ id: string; question: string; options?: string[]; correctAnswer: string }>
  >([]);
  const [roomQuizPick, setRoomQuizPick] = useState<Record<string, string>>({});
  const [roomFlashcards, setRoomFlashcards] = useState<Array<{ front: string; back: string }>>([]);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [recap, setRecap] = useState<RoomRecapResult | null>(null);
  const [generatingRecap, setGeneratingRecap] = useState(false);
  const [savedRecap, setSavedRecap] = useState(false);
  const [extendingSession, setExtendingSession] = useState(false);
  const [clockTick, setClockTick] = useState(Date.now());

  const wsRef = useRef<WebSocket | null>(null);
  const livekitRoomRef = useRef<Room | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const localVideoElRef = useRef<HTMLVideoElement | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const intentionalLeaveRef = useRef(false);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const pingTimerRef = useRef<number | null>(null);
  const tokenRefreshTimerRef = useRef<number | null>(null);
  const joinSpecRef = useRef<{
    roomCode: string;
    opts?: {
      createIfMissing?: boolean;
      title?: string;
      subject?: string;
      durationMinutes?: number;
      isPrivate?: boolean;
      hasInviteLink?: boolean;
    };
  } | null>(null);
  const activeTokenProviderRef = useRef<'livekit' | 'webrtc'>('webrtc');

  useEffect(() => {
    if (propCapabilities) {
      setCapabilities(propCapabilities);
    }
  }, [propCapabilities]);

  useEffect(() => {
    studyApi
      .getRoomCapabilities()
      .then((caps) => {
        setCapabilities(caps);
        setNewDuration((prev) =>
          clampRoomDurationMinutes(prev, caps.provider === 'livekit'),
        );
      })
      .catch(() => {
        // Keep safe 4h fallback capabilities
      });
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const list = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(list.filter((d) => d.kind === 'videoinput'));
      setAudioDevices(list.filter((d) => d.kind === 'audioinput'));
    } catch {
      // Ignore if device enumeration is blocked
    }
  }, []);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  // Update elapsed & countdown clocks once per second while in a room
  useEffect(() => {
    if (!roomMeta?.endsAt) return;
    setClockTick(Date.now());
    const interval = window.setInterval(() => {
      setClockTick(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [roomMeta?.endsAt]);

  const sendWs = useCallback((payload: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (pingTimerRef.current !== null) {
      window.clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    }
    if (tokenRefreshTimerRef.current !== null) {
      window.clearInterval(tokenRefreshTimerRef.current);
      tokenRefreshTimerRef.current = null;
    }
  }, []);

  const cleanupMediaAndPeers = useCallback(() => {
    peersRef.current.forEach((pc) => pc.close());
    peersRef.current.clear();
    if (livekitRoomRef.current) {
      livekitRoomRef.current.disconnect().catch(() => {});
      livekitRoomRef.current = null;
    }
    setRemoteStreams({});
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setRoomToken(null);
    activeTokenProviderRef.current = 'webrtc';
  }, []);

  const connectLiveKitRoom = useCallback(async (tokenInfo: RoomTokenPayload) => {
    if (tokenInfo.provider !== 'livekit' || !tokenInfo.serverUrl) return;
    try {
      if (livekitRoomRef.current) {
        await livekitRoomRef.current.disconnect();
      }
      const lkRoom = new Room({ adaptiveStream: true, dynacast: true });
      const syncParticipantStream = (participant: RemoteParticipant) => {
        const tracks = Array.from(participant.trackPublications.values())
          .map((pub) => pub.track?.mediaStreamTrack)
          .filter((t): t is MediaStreamTrack => Boolean(t));
        if (tracks.length > 0) {
          setRemoteStreams((prev) => ({
            ...prev,
            [participant.identity]: new MediaStream(tracks),
          }));
        }
      };

      lkRoom.on(RoomEvent.TrackSubscribed, (_track, _pub, participant) => {
        syncParticipantStream(participant);
      });
      lkRoom.on(RoomEvent.TrackUnsubscribed, (_track, _pub, participant) => {
        syncParticipantStream(participant);
      });
      lkRoom.on(RoomEvent.ParticipantDisconnected, (participant) => {
        setRemoteStreams((prev) => {
          const copy = { ...prev };
          delete copy[participant.identity];
          return copy;
        });
      });

      await lkRoom.connect(tokenInfo.serverUrl, tokenInfo.token);
      livekitRoomRef.current = lkRoom;
      activeTokenProviderRef.current = 'livekit';
    } catch {
      setMediaWarning(
        'LiveKit SFU connection unavailable; falling back to built-in peer audio/video signaling.',
      );
      activeTokenProviderRef.current = 'webrtc';
    }
  }, []);

  const setupRoomSessionToken = useCallback(
    async (roomCode: string) => {
      try {
        const tokenPayload = await studyApi.requestRoomToken(roomCode, {
          uid: profile.uid,
          displayName: profile.displayName,
        });
        setRoomToken(tokenPayload);
        activeTokenProviderRef.current = tokenPayload.provider;
        if (tokenPayload.provider === 'livekit' && tokenPayload.serverUrl) {
          await connectLiveKitRoom(tokenPayload);
        }

        if (tokenRefreshTimerRef.current !== null) {
          window.clearInterval(tokenRefreshTimerRef.current);
        }
        tokenRefreshTimerRef.current = window.setInterval(async () => {
          try {
            const refreshed = await studyApi.refreshRoomToken(roomCode, {
              uid: profile.uid,
              displayName: profile.displayName,
            });
            setRoomToken(refreshed);
          } catch {
            // Silent retry next interval
          }
        }, 20 * 60 * 1000);
      } catch {
        // Fallback WebSocket collaboration stays active
      }
    },
    [connectLiveKitRoom, profile.displayName, profile.uid],
  );

  const createPeerConnection = useCallback(
    (remoteUid: string, isInitiator: boolean) => {
      if (activeTokenProviderRef.current === 'livekit') {
        return null;
      }
      const existing = peersRef.current.get(remoteUid);
      if (existing) return existing;

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });

      const activeStream = screenStreamRef.current || localStreamRef.current;
      if (activeStream) {
        activeStream.getTracks().forEach((track) => {
          pc.addTrack(track, activeStream);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'rtc:signal',
            targetUid: remoteUid,
            signalType: 'ice-candidate',
            payload: event.candidate,
          });
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({ ...prev, [remoteUid]: stream }));
        }
      };

      if (isInitiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer).then(() => offer))
          .then((offer) => {
            sendWs({
              type: 'rtc:signal',
              targetUid: remoteUid,
              signalType: 'offer',
              payload: offer,
            });
          })
          .catch(() => {
            // Peer signaling retryable when media changes
          });
      }

      peersRef.current.set(remoteUid, pc);
      return pc;
    },
    [sendWs],
  );

  const joinRoomSocket = useCallback(
    (
      roomCode: string,
      opts?: {
        createIfMissing?: boolean;
        title?: string;
        subject?: string;
        durationMinutes?: number;
        isPrivate?: boolean;
        hasInviteLink?: boolean;
        isReconnect?: boolean;
      },
    ) => {
      intentionalLeaveRef.current = false;
      joinSpecRef.current = { roomCode, opts };
      if (!opts?.isReconnect) {
        setRoomError(null);
        setLobbyError(null);
        setRecap(null);
        setSavedRecap(false);
        reconnectAttemptRef.current = 0;
      }
      setConnectionState('connecting');

      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (pingTimerRef.current !== null) {
        window.clearInterval(pingTimerRef.current);
        pingTimerRef.current = null;
      }

      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }

      // Connect directly to the Render backend (not the Vercel frontend host).
      const ws = new WebSocket('wss://studyxvibe-app.onrender.com/ws/rooms');
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttemptRef.current = 0;
        setConnectionState('connected');
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomCode,
            uid: profile.uid,
            displayName: profile.displayName,
            educationStage: profile.educationStage,
            isMinorSafeMode: profile.isMinorSafeMode,
            micMuted: true,
            videoEnabled: false,
            createIfMissing: opts?.createIfMissing ?? false,
            title: opts?.title,
            subject: opts?.subject,
            durationMinutes: opts?.durationMinutes,
            isPrivate: opts?.isPrivate,
            hasInviteLink: opts?.hasInviteLink ?? true,
          }),
        );
        pingTimerRef.current = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20000);
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(event.data) as Record<string, unknown>;
        const msgType = String(msg.type || '');

        if (msgType === 'pong') {
          return;
        }

        if (msgType === 'error') {
          const message = String(msg.message || 'Unable to enter room.');
          setLobbyError(message);
          setRoomError(message);
          if (!opts?.isReconnect) {
            setConnectionState('disconnected');
          }
          return;
        }

        if (msgType === 'room:state') {
          const st = msg.state as {
            roomCode: string;
            title: string;
            subject: string;
            ownerUid: string;
            ownerName: string;
            isPrivate: boolean;
            isLocked: boolean;
            startedAt: number;
            endsAt: number;
            durationMinutes: number;
            maxDurationMinutes: number;
            provider: 'livekit' | 'webrtc';
            participants: RoomParticipantState[];
            whiteboard: WhiteboardShape[];
            materials: SharedRoomMaterial[];
            messages: RoomChatMessage[];
            quizLog: string[];
          };
          setActiveRoomCode(st.roomCode);
          setRoomMeta({
            title: st.title,
            subject: st.subject,
            ownerUid: st.ownerUid,
            ownerName: st.ownerName,
            isPrivate: st.isPrivate,
            isLocked: st.isLocked,
            startedAt: st.startedAt || Date.now(),
            endsAt: st.endsAt,
            durationMinutes: st.durationMinutes || 60,
            maxDurationMinutes: st.maxDurationMinutes || 240,
            provider: st.provider || 'webrtc',
          });
          setParticipants(st.participants);
          setWhiteboard(st.whiteboard);
          setMaterials(st.materials);
          setMessages(st.messages);
          setQuizLog(st.quizLog);
          setRoomError(null);
          if (!opts?.isReconnect) {
            onProgress('session');
            setupRoomSessionToken(st.roomCode);
          }
          return;
        }

        if (msgType === 'room:extended') {
          const endsAt = Number(msg.endsAt || 0);
          const durationMinutes = Number(msg.durationMinutes || 60);
          if (endsAt > 0) {
            setRoomMeta((prev) =>
              prev ? { ...prev, endsAt, durationMinutes } : prev,
            );
          }
          return;
        }

        if (msgType === 'participant:joined') {
          const p = msg.participant as RoomParticipantState;
          setParticipants((prev) =>
            prev.some((x) => x.uid === p.uid) ? prev : [...prev, p],
          );
          createPeerConnection(p.uid, true);
          return;
        }

        if (msgType === 'participant:updated') {
          const p = msg.participant as RoomParticipantState;
          setParticipants((prev) => prev.map((x) => (x.uid === p.uid ? p : x)));
          return;
        }

        if (msgType === 'participant:left') {
          const leftUid = String(msg.uid || '');
          setParticipants((prev) => prev.filter((x) => x.uid !== leftUid));
          peersRef.current.get(leftUid)?.close();
          peersRef.current.delete(leftUid);
          setRemoteStreams((prev) => {
            const copy = { ...prev };
            delete copy[leftUid];
            return copy;
          });
          return;
        }

        if (msgType === 'rtc:signal') {
          if (activeTokenProviderRef.current === 'livekit') return;
          const fromUid = String(msg.fromUid || '');
          const signalType = String(msg.signalType || '');
          const payload = msg.payload as RTCSessionDescriptionInit | RTCIceCandidateInit;
          const pc = createPeerConnection(fromUid, false);
          if (!pc) return;
          try {
            if (signalType === 'offer') {
              await pc.setRemoteDescription(
                new RTCSessionDescription(payload as RTCSessionDescriptionInit),
              );
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              sendWs({
                type: 'rtc:signal',
                targetUid: fromUid,
                signalType: 'answer',
                payload: answer,
              });
            } else if (signalType === 'answer') {
              await pc.setRemoteDescription(
                new RTCSessionDescription(payload as RTCSessionDescriptionInit),
              );
            } else if (signalType === 'ice-candidate') {
              await pc.addIceCandidate(new RTCIceCandidate(payload as RTCIceCandidateInit));
            }
          } catch {
            // Ignore transient negotiation race
          }
          return;
        }

        if (msgType === 'wb:added') {
          const shape = msg.shape as WhiteboardShape;
          setWhiteboard((prev) => (prev.some((s) => s.id === shape.id) ? prev : [...prev, shape]));
          return;
        }
        if (msgType === 'wb:removed') {
          const id = String(msg.id || '');
          setWhiteboard((prev) => prev.filter((s) => s.id !== id));
          return;
        }
        if (msgType === 'wb:cleared') {
          setWhiteboard([]);
          return;
        }

        if (msgType === 'material:shared') {
          const mat = msg.material as SharedRoomMaterial;
          setMaterials((prev) => (prev.some((m) => m.id === mat.id) ? prev : [...prev, mat]));
          return;
        }
        if (msgType === 'material:updated') {
          const matId = String(msg.materialId || '');
          const allowDownload = Boolean(msg.allowDownload);
          setMaterials((prev) =>
            prev.map((m) => (m.id === matId ? { ...m, allowDownload } : m)),
          );
          return;
        }

        if (msgType === 'chat:new') {
          const entry = msg.entry as RoomChatMessage;
          setMessages((prev) => (prev.some((m) => m.id === entry.id) ? prev : [...prev, entry]));
          return;
        }

        if (msgType === 'room:locked') {
          const isLocked = Boolean(msg.isLocked);
          setRoomMeta((prev) => (prev ? { ...prev, isLocked } : prev));
          return;
        }

        if (msgType === 'room:kicked') {
          intentionalLeaveRef.current = true;
          clearTimers();
          setRoomError(String(msg.reason || 'Removed from room.'));
          cleanupMediaAndPeers();
          setActiveRoomCode(null);
        }
      };

      ws.onclose = () => {
        if (pingTimerRef.current !== null) {
          window.clearInterval(pingTimerRef.current);
          pingTimerRef.current = null;
        }
        if (intentionalLeaveRef.current || !joinSpecRef.current) {
          setConnectionState('disconnected');
          return;
        }
        setConnectionState('connecting');
        const attempt = reconnectAttemptRef.current;
        const delayMs = Math.min(12000, 1500 * Math.pow(2, attempt));
        reconnectAttemptRef.current = attempt + 1;
        reconnectTimerRef.current = window.setTimeout(() => {
          const spec = joinSpecRef.current;
          if (spec && !intentionalLeaveRef.current) {
            joinRoomSocket(spec.roomCode, { ...spec.opts, isReconnect: true });
          }
        }, delayMs);
      };
    },
    [
      cleanupMediaAndPeers,
      clearTimers,
      createPeerConnection,
      onProgress,
      profile.displayName,
      profile.educationStage,
      profile.isMinorSafeMode,
      profile.uid,
      sendWs,
      setupRoomSessionToken,
    ],
  );

  // Auto-join if URL or dashboard passed a room code
  useEffect(() => {
    if (initialJoinCode && !activeRoomCode) {
      joinRoomSocket(initialJoinCode.toUpperCase(), {
        createIfMissing: true,
        title: `${profile.subjects[0] || 'Study'} Vibe Session`,
        subject: profile.subjects[0] || 'General Study',
        durationMinutes: 60,
        isPrivate: true,
        hasInviteLink: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJoinCode]);

  useEffect(() => {
    return () => {
      intentionalLeaveRef.current = true;
      clearTimers();
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
      cleanupMediaAndPeers();
    };
  }, [cleanupMediaAndPeers, clearTimers]);

  // Attach local video stream whenever toggled
  useEffect(() => {
    if (localVideoElRef.current) {
      localVideoElRef.current.srcObject = screenStreamRef.current || localStreamRef.current;
    }
  }, [videoEnabled, screenSharing]);

  const handleExtendSession = async () => {
    if (!activeRoomCode || !roomMeta || extendingSession) return;
    setExtendingSession(true);
    setRoomError(null);
    try {
      const res = await studyApi.extendServerRoom(activeRoomCode, {
        ownerUid: profile.uid,
        addMinutes: 30,
      });
      setRoomMeta((prev) =>
        prev
          ? {
              ...prev,
              endsAt: res.endsAt,
              durationMinutes: res.durationMinutes,
            }
          : prev,
      );
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Unable to extend study session.');
    } finally {
      setExtendingSession(false);
    }
  };

  const handleCreatePrivateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLobbyError(null);
    const title = newTitle.trim() || `${newSubject || 'Group'} Study Room`;
    const roomCode = generateRoomCode();
    try {
      await studyApi.createServerRoom({
        roomCode,
        title,
        subject: newSubject.trim() || 'General',
        ownerUid: profile.uid,
        ownerName: profile.displayName,
        durationMinutes: newDuration,
        isPrivate: newPrivate,
      });
      await onPersistRoom({
        id: `room_${roomCode}`,
        roomCode,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        title,
        subject: newSubject.trim() || 'General',
        durationMinutes: newDuration,
        isPrivate: newPrivate,
        allowedUids: [profile.uid],
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      joinRoomSocket(roomCode, {
        createIfMissing: true,
        title,
        subject: newSubject.trim() || 'General',
        durationMinutes: newDuration,
        isPrivate: newPrivate,
        hasInviteLink: true,
      });
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : 'Unable to create study room.');
    }
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinInput.trim().toUpperCase();
    if (!clean) {
      setLobbyError('Enter a room code to join.');
      return;
    }
    joinRoomSocket(clean, { createIfMissing: false, hasInviteLink: true });
  };

  const toggleMediaStream = async (wantVideo: boolean, wantMicUnmuted: boolean) => {
    setMediaWarning(null);
    try {
      if (livekitRoomRef.current && activeTokenProviderRef.current === 'livekit') {
        await livekitRoomRef.current.localParticipant.setCameraEnabled(wantVideo);
        await livekitRoomRef.current.localParticipant.setMicrophoneEnabled(wantMicUnmuted);
        setVideoEnabled(wantVideo);
        setMicMuted(!wantMicUnmuted);
        sendWs({
          type: 'media:status',
          videoEnabled: wantVideo,
          micMuted: !wantMicUnmuted,
          screenSharing,
        });
        return;
      }

      if (!wantVideo && wantMicUnmuted === false && !screenSharing) {
        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
        setVideoEnabled(false);
        setMicMuted(true);
        sendWs({ type: 'media:status', videoEnabled: false, micMuted: true, screenSharing: false });
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaWarning('Camera/microphone APIs are unavailable in this browser context.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantVideo
          ? selectedVideoId
            ? { deviceId: { exact: selectedVideoId } }
            : true
          : false,
        audio: wantMicUnmuted
          ? selectedAudioId
            ? { deviceId: { exact: selectedAudioId } }
            : true
          : false,
      });

      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = stream;
      if (localVideoElRef.current && !screenSharing) {
        localVideoElRef.current.srcObject = stream;
      }

      peersRef.current.forEach((pc) => {
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      });

      setVideoEnabled(wantVideo);
      setMicMuted(!wantMicUnmuted);
      await refreshDevices();
      sendWs({
        type: 'media:status',
        videoEnabled: wantVideo,
        micMuted: !wantMicUnmuted,
        screenSharing,
      });
    } catch {
      setMediaWarning(
        'Camera or microphone permission was denied or no hardware device was detected. You can still share screens, draw on the whiteboard, and collaborate in real time.',
      );
    }
  };

  const toggleScreenShare = async () => {
    setMediaWarning(null);
    if (livekitRoomRef.current && activeTokenProviderRef.current === 'livekit') {
      try {
        const nextState = !screenSharing;
        await livekitRoomRef.current.localParticipant.setScreenShareEnabled(nextState);
        setScreenSharing(nextState);
        sendWs({ type: 'media:status', videoEnabled, micMuted, screenSharing: nextState });
      } catch {
        setMediaWarning('Screen sharing was cancelled or blocked by browser permissions.');
      }
      return;
    }

    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setScreenSharing(false);
      if (localVideoElRef.current) {
        localVideoElRef.current.srcObject = localStreamRef.current;
      }
      sendWs({ type: 'media:status', videoEnabled, micMuted, screenSharing: false });
      return;
    }

    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setMediaWarning('Screen sharing is not supported in this browser.');
        return;
      }
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      screenStreamRef.current = displayStream;
      setScreenSharing(true);
      if (localVideoElRef.current) {
        localVideoElRef.current.srcObject = displayStream;
      }
      displayStream.getVideoTracks()[0].onended = () => {
        setScreenSharing(false);
        screenStreamRef.current = null;
        sendWs({ type: 'media:status', videoEnabled, micMuted, screenSharing: false });
      };
      sendWs({ type: 'media:status', videoEnabled, micMuted, screenSharing: true });
    } catch {
      setMediaWarning('Screen sharing was cancelled or blocked by browser permissions.');
    }
  };

  const handleLeaveRoom = () => {
    intentionalLeaveRef.current = true;
    joinSpecRef.current = null;
    clearTimers();
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    cleanupMediaAndPeers();
    setActiveRoomCode(null);
    setRoomMeta(null);
    setConnectionState('disconnected');
  };

  const handleShareFileInRoom = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = await readStudyFile(file);
      sendWs({
        type: 'material:share',
        material: {
          id: `mat_${Date.now()}`,
          title: file.name,
          mimeType: payload.mimeType || 'text/plain',
          contentText:
            payload.textContent ||
            `Shared PDF/Document: ${file.name} (${payload.mimeType})`,
          allowDownload: true,
        },
      });
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Unable to share file.');
    }
  };

  const handleShareResourceLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle.trim() || !linkUrl.trim()) return;
    try {
      const parsed = new URL(linkUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setRoomError('Resource links must start with https:// or http://');
        return;
      }
      sendWs({
        type: 'material:share',
        material: {
          id: `link_${Date.now()}`,
          title: linkTitle.trim(),
          mimeType: 'text/uri-list',
          contentText: `Resource Link: ${parsed.toString()}`,
          allowDownload: true,
        },
      });
      setLinkTitle('');
      setLinkUrl('');
    } catch {
      setRoomError('Please enter a valid web URL (e.g. https://...).');
    }
  };

  const handleInRoomAiAction = async (kind: 'notes' | 'ask' | 'quiz' | 'flashcards') => {
    const topicText = aiPrompt.trim() || roomMeta?.subject || 'Current Study Topic';
    setAiLoading(true);
    setRoomError(null);
    try {
      if (kind === 'ask') {
        const res = await studyApi.askTutor({
          question: topicText,
          style: 'simple',
          history: [],
          educationProfile: profile,
        });
        sendWs({
          type: 'chat:send',
          kind: 'ai',
          text: `**Ask AI (${topicText})**\n${res.answer}`,
        });
      } else if (kind === 'notes') {
        const res = await studyApi.generateNotes({
          topic: topicText,
          subject: roomMeta?.subject || 'General',
          style: 'short',
          educationProfile: profile,
        });
        sendWs({
          type: 'material:share',
          material: {
            id: `ainote_${Date.now()}`,
            title: `Group Notes: ${res.title}`,
            mimeType: 'text/markdown',
            contentText: res.markdown,
            allowDownload: true,
          },
        });
        sendWs({
          type: 'chat:send',
          kind: 'ai',
          text: `Shared group notes for "${res.title}" in the Shared Materials panel.`,
        });
      } else if (kind === 'quiz') {
        const res = await studyApi.generateQuiz({
          subject: roomMeta?.subject || 'General',
          topic: topicText,
          difficulty: 'medium',
          questionCount: 3,
          questionTypes: ['mcq'],
          educationProfile: profile,
        });
        setRoomQuiz(res.questions);
        setRoomQuizPick({});
        sendWs({ type: 'quiz:record', summary: `Group quiz on ${topicText}` });
      } else if (kind === 'flashcards') {
        const res = await studyApi.generateRemix({
          title: topicText,
          subject: roomMeta?.subject || 'General',
          educationProfile: profile,
          material: {
            fileName: topicText,
            mimeType: 'text/plain',
            textContent: `Create study flashcards for ${topicText} (${roomMeta?.subject || 'General'}).`,
          },
        });
        setRoomFlashcards(res.flashcards);
      }
      setAiPrompt('');
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'In-room AI action failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateRecap = async () => {
    if (!roomMeta) return;
    setGeneratingRecap(true);
    setRoomError(null);
    try {
      const result = await studyApi.generateRoomRecap({
        roomTitle: roomMeta.title,
        subject: roomMeta.subject,
        materialsShared: materials.map((m) => m.title),
        questionsDiscussed: messages
          .filter((m) => m.kind !== 'system')
          .slice(-20)
          .map((m) => m.text.slice(0, 180)),
        quizSummary: quizLog.join('; ') || 'No group quiz run',
        educationProfile: profile,
      });
      setRecap(result);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Could not generate session recap.');
    } finally {
      setGeneratingRecap(false);
    }
  };

  // --- LOBBY VIEW ---
  if (!activeRoomCode || !roomMeta) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Vibe Together — Live Collaborative Study Rooms
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Private video &amp; audio rooms with screen sharing, a real-time whiteboard, shared
            materials, and built-in AI study tools.
          </p>
        </div>

        {lobbyError && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
            {lobbyError}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Create Private Room */}
          <form
            onSubmit={handleCreatePrivateRoom}
            className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-t-4 border-t-[#0D9488] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
              <Video className="w-5 h-5 text-[#0D9488]" />
              Create a Private Study Room
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Room Name
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Calculus Midterm Prep"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Subject / Topic
                </label>
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white focus:outline-none focus:border-[#1D63DC]"
                />
              </div>
              <div>
                <label
                  htmlFor="vibe-duration-select"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Duration
                </label>
                <select
                  id="vibe-duration-select"
                  value={newDuration}
                  onChange={(e) => setNewDuration(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
                >
                  {capabilities.supportedDurations.map((opt) => (
                    <option key={opt.minutes} value={opt.minutes}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              data-testid="vibe-duration-capability-notice"
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed"
            >
              {capabilities.notice}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newPrivate}
                onChange={(e) => setNewPrivate(e.target.checked)}
                className="rounded border-slate-300 text-[#1D63DC]"
              />
              <span>Private room (invite link or room code required)</span>
            </label>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#1D63DC] text-white text-sm font-semibold rounded-xl hover:bg-[#1752BA] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create &amp; Enter Room
            </button>
          </form>

          {/* Join Room & Saved Rooms */}
          <div className="lg:col-span-6 space-y-6">
            <form
              onSubmit={handleJoinByCode}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                Join with Room Code
              </h2>
              <div className="flex gap-2.5">
                <input
                  type="text"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  placeholder="Enter code (e.g. VIBE-482K9M)"
                  className="flex-1 px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0D9488] text-white text-sm font-semibold rounded-xl hover:bg-teal-700 cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white mb-3">
                Your Recent &amp; Invited Rooms
              </h2>
              {savedRooms.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No rooms yet. Create a room on the left and copy the invite link for friends.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savedRooms.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                          {r.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                          {r.roomCode} · {r.subject}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          joinRoomSocket(r.roomCode, {
                            createIfMissing: true,
                            title: r.title,
                            subject: r.subject,
                            durationMinutes: r.durationMinutes,
                            isPrivate: r.isPrivate,
                            hasInviteLink: true,
                          })
                        }
                        className="px-3.5 py-1.5 bg-[#0F2442] dark:bg-[#1D63DC] text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Rejoin
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- LIVE STUDY ROOM VIEW ---
  const isOwner = roomMeta.ownerUid === profile.uid;
  const shareableInviteUrl = `${window.location.origin}/?room=${activeRoomCode}`;
  const elapsedSeconds = Math.max(0, Math.floor((clockTick - roomMeta.startedAt) / 1000));
  const elapsedText = formatSessionClock(elapsedSeconds);
  const expiryState = getExpiryWarningState(roomMeta.endsAt, clockTick);
  const remainingText = formatSessionClock(expiryState.remainingSeconds);

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Room Header Bar */}
      <div className="bg-[#0F2442] text-white rounded-2xl px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-4 min-w-0">
        <div className="min-w-0 max-w-full">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
            <span className="font-mono font-semibold text-amber-300">{activeRoomCode}</span>
            <span>·</span>
            <span>{roomMeta.subject}</span>
            <span>·</span>
            <span data-testid="room-connection-state">
              {connectionState === 'connected' ? 'Live Connected' : 'Reconnecting...'}
            </span>
            <span>·</span>
            <span className="font-mono tabular-nums inline-flex items-center gap-1" title="Elapsed time">
              <Clock className="w-3.5 h-3.5 text-teal-300" />
              Elapsed {elapsedText}
            </span>
            <span>·</span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                expiryState.isWarning || expiryState.isExpired ? 'text-amber-300' : 'text-white'
              }`}
              title="Remaining session time"
            >
              Left {remainingText}
            </span>
            <span>·</span>
            <span className="text-[11px] uppercase tracking-wider text-slate-400">
              {roomToken?.provider === 'livekit' ? 'LiveKit SFU' : 'WebRTC (4h cap)'}
            </span>
          </div>
          <h1 className="font-display text-xl font-bold mt-0.5">{roomMeta.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(shareableInviteUrl);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-semibold rounded-lg cursor-pointer"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-teal-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Invite Link Copied' : 'Copy Invite Link'}
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={() => sendWs({ type: 'room:lock', isLocked: !roomMeta.isLocked })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-xs font-semibold rounded-lg cursor-pointer"
            >
              {roomMeta.isLocked ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Unlock className="w-3.5 h-3.5" />}
              {roomMeta.isLocked ? 'Unlock Room' : 'Lock Room'}
            </button>
          )}

          {isOwner && roomMeta.durationMinutes < roomMeta.maxDurationMinutes && (
            <button
              type="button"
              disabled={extendingSession}
              onClick={handleExtendSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              {extendingSession ? 'Extending...' : 'Extend +30m'}
            </button>
          )}

          <button
            type="button"
            onClick={handleGenerateRecap}
            disabled={generatingRecap}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F59E0B] text-[#0F2442] text-xs font-bold rounded-lg hover:bg-amber-400 cursor-pointer"
          >
            {generatingRecap ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Vibe Session Recap
          </button>

          <button
            type="button"
            onClick={handleLeaveRoom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            Leave
          </button>
        </div>
      </div>

      {(expiryState.isWarning || expiryState.isExpired) && (
        <div
          role="alert"
          data-testid="room-expiry-warning"
          className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {expiryState.isExpired
                ? 'Scheduled session timer reached 00:00:00 — generate your Vibe Session Recap or extend the room.'
                : `Session ending soon (${remainingText} remaining) — save your materials or extend by 30 minutes.`}
            </span>
          </div>
          {isOwner && roomMeta.durationMinutes < roomMeta.maxDurationMinutes && (
            <button
              type="button"
              disabled={extendingSession}
              onClick={handleExtendSession}
              className="px-3 py-1.5 bg-amber-600 text-white font-semibold rounded-lg hover:bg-amber-700 cursor-pointer shrink-0"
            >
              {extendingSession ? 'Extending...' : 'Extend +30m'}
            </button>
          )}
        </div>
      )}

      {mediaWarning && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
          {mediaWarning}
        </div>
      )}
      {roomError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-800 dark:text-red-200">
          {roomError}
        </div>
      )}

      {/* Session Recap Panel (when generated) */}
      {recap && (
        <div className="bg-white dark:bg-slate-900 border border-[#0D9488] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0D9488] dark:text-teal-400">
                Vibe Session Recap
              </p>
              <h2 className="font-display text-xl font-bold text-[#0F2442] dark:text-white">
                {recap.title}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savedRecap}
                onClick={async () => {
                  await onSaveToLibrary({
                    itemType: 'recap',
                    title: recap.title,
                    subject: roomMeta.subject,
                    educationStage: profile.educationStage,
                    summary: `Topics: ${recap.topicsCovered.join(', ')}`.slice(0, 200),
                    contentMarkdown: recap.recapMarkdown,
                    isFavorite: false,
                  });
                  setSavedRecap(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0D9488] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {savedRecap ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                {savedRecap ? 'Saved to Library' : 'Save Recap'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadItemAsPdf({
                    id: 'recap',
                    ownerId: profile.uid,
                    itemType: 'recap',
                    title: recap.title,
                    subject: roomMeta.subject,
                    educationStage: profile.educationStage,
                    summary: '',
                    contentMarkdown: recap.recapMarkdown,
                    isFavorite: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-lg text-[#0F2442] dark:text-slate-200 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadItemAsDocx({
                    id: 'recap',
                    ownerId: profile.uid,
                    itemType: 'recap',
                    title: recap.title,
                    subject: roomMeta.subject,
                    educationStage: profile.educationStage,
                    summary: '',
                    contentMarkdown: recap.recapMarkdown,
                    isFavorite: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-lg text-[#0F2442] dark:text-slate-200 cursor-pointer"
              >
                DOCX
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadItemAsTxt({
                    id: 'recap',
                    ownerId: profile.uid,
                    itemType: 'recap',
                    title: recap.title,
                    subject: roomMeta.subject,
                    educationStage: profile.educationStage,
                    summary: '',
                    contentMarkdown: recap.recapMarkdown,
                    isFavorite: false,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-lg text-[#0F2442] dark:text-slate-200 cursor-pointer"
              >
                TXT
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="font-semibold text-[#0F2442] dark:text-white mb-1.5">Topics Covered</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {recap.topicsCovered.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="font-semibold text-[#0F2442] dark:text-white mb-1.5">
                Pending Questions
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {recap.pendingQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <p className="font-semibold text-[#0F2442] dark:text-white mb-1.5">
                Suggested Revision Tasks
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {recap.suggestedRevisionTasks.map((task, i) => (
                  <li key={i}>{task}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Main Collaborative Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-w-0">
        {/* Left 8 cols: Video Strip + Workspace (Whiteboard / Materials / In-Room AI) */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* WebRTC Video Strip & Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 min-w-0">
            <div
              className={`grid gap-3 ${
                participants.filter((p) => p.uid !== profile.uid).length === 0
                  ? 'sm:grid-cols-2'
                  : 'sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {/* Local Participant Tile */}
              <div className="aspect-video rounded-xl bg-[#0F2442] text-white relative overflow-hidden flex items-center justify-center">
                {videoEnabled || screenSharing ? (
                  <video
                    ref={localVideoElRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center flex flex-col items-center">
                    <UserAvatar
                      name={profile.displayName}
                      photoUrl={profile.photoUrl}
                      size="lg"
                    />
                    <p className="text-xs text-slate-300 mt-2">Camera off</p>
                  </div>
                )}
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] bg-black/50 px-2.5 py-1 rounded-lg">
                  <span>{profile.displayName} (You)</span>
                  <span>{micMuted ? 'Muted' : 'Mic On'}</span>
                </div>
              </div>

              {participants.filter((p) => p.uid !== profile.uid).length === 0 && (
                <div className="aspect-video rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-[#F8FAFC] dark:bg-slate-800/70 p-4 flex flex-col items-center justify-center text-center gap-2">
                  <Users className="w-5 h-5 text-[#0D9488]" />
                  <div>
                    <p className="text-xs font-semibold text-[#0F2442] dark:text-white">
                      Waiting for study partners
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Share room code{' '}
                      <span className="font-mono font-semibold text-[#0F2442] dark:text-white">
                        {activeRoomCode}
                      </span>{' '}
                      or send the invite link.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(shareableInviteUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F2442] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedLink ? 'Link Copied' : 'Copy Invite Link'}
                  </button>
                </div>
              )}

              {/* Remote Participant Tiles */}
              {participants
                .filter((p) => p.uid !== profile.uid)
                .map((peer) => {
                  const stream = remoteStreams[peer.uid];
                  return (
                    <div
                      key={peer.uid}
                      className="aspect-video rounded-xl bg-slate-800 text-white relative overflow-hidden flex items-center justify-center"
                    >
                      {stream ? (
                        <RemoteVideoTile stream={stream} label={peer.displayName} />
                      ) : (
                        <div className="text-center flex flex-col items-center">
                          <UserAvatar name={peer.displayName} size="lg" />
                          <p className="text-xs text-slate-300 mt-2">{peer.educationStage}</p>
                        </div>
                      )}
                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] bg-black/50 px-2.5 py-1 rounded-lg">
                        <span>{peer.displayName}</span>
                        <span>{peer.micMuted ? 'Muted' : 'Mic On'}</span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Media & Device Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleMediaStream(videoEnabled, micMuted)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    micMuted
                      ? 'bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      : 'bg-[#0D9488] text-white'
                  }`}
                >
                  {micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {micMuted ? 'Unmute Mic' : 'Mute Mic'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleMediaStream(!videoEnabled, !micMuted)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    videoEnabled
                      ? 'bg-[#1D63DC] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {videoEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                  {videoEnabled ? 'Camera On' : 'Turn Camera On'}
                </button>
                <button
                  type="button"
                  onClick={toggleScreenShare}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                    screenSharing
                      ? 'bg-[#4B5D2A] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <MonitorUp className="w-3.5 h-3.5" />
                  {screenSharing ? 'Stop Sharing' : 'Share Screen'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {videoDevices.length > 0 && (
                  <select
                    aria-label="Select camera"
                    value={selectedVideoId}
                    onChange={(e) => setSelectedVideoId(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white max-w-[160px]"
                  >
                    <option value="">Default Camera</option>
                    {videoDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Camera ${i + 1}`}
                      </option>
                    ))}
                  </select>
                )}
                {audioDevices.length > 0 && (
                  <select
                    aria-label="Select microphone"
                    value={selectedAudioId}
                    onChange={(e) => setSelectedAudioId(e.target.value)}
                    className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white max-w-[160px]"
                  >
                    <option value="">Default Mic</option>
                    {audioDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* Room Collaborative Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl w-full sm:w-fit max-w-full">
            <button
              type="button"
              onClick={() => setWorkspaceTab('whiteboard')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                workspaceTab === 'whiteboard'
                  ? 'bg-white dark:bg-slate-700 text-[#0F2442] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
              }`}
            >
              Collaborative Whiteboard
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('materials')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                workspaceTab === 'materials'
                  ? 'bg-white dark:bg-slate-700 text-[#0F2442] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
              }`}
            >
              Shared Materials ({materials.length})
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('ai')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                workspaceTab === 'ai'
                  ? 'bg-white dark:bg-slate-700 text-[#0F2442] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2442] dark:hover:text-white'
              }`}
            >
              In-Room AI Tools
            </button>
          </div>

          {workspaceTab === 'whiteboard' && (
            <CollaborativeWhiteboard
              shapes={whiteboard}
              authorUid={profile.uid}
              authorName={profile.displayName}
              onAddShape={(shape) => {
                setWhiteboard((prev) => [...prev, shape]);
                sendWs({ type: 'wb:add', shape });
              }}
              onUndo={() => sendWs({ type: 'wb:undo' })}
              onClear={() => sendWs({ type: 'wb:clear' })}
            />
          )}

          {workspaceTab === 'materials' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                  Shared Study Materials
                </h2>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload PDF / Notes</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,.csv"
                    onChange={handleShareFileInRoom}
                    className="sr-only"
                  />
                </label>
              </div>

              <form onSubmit={handleShareResourceLink} className="grid sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Resource title"
                  className="sm:col-span-4 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
                />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="sm:col-span-6 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 bg-slate-100 dark:bg-slate-800 text-[#0F2442] dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" /> Share
                </button>
              </form>

              {materials.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                  No materials shared in this room yet. Upload notes or share a study link above.
                </p>
              ) : (
                <div className="space-y-3">
                  {materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-[#0F2442] dark:text-white flex items-center gap-1.5">
                            <FileText className="w-4 h-4 text-[#1D63DC] dark:text-sky-400" />
                            {mat.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Shared by {mat.sharedByName} · {mat.allowDownload ? 'Downloads allowed' : 'View only'}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {(isOwner || mat.sharedByUid === profile.uid) && (
                            <button
                              type="button"
                              onClick={() =>
                                sendWs({
                                  type: 'material:toggle-download',
                                  materialId: mat.id,
                                  allowDownload: !mat.allowDownload,
                                })
                              }
                              className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              {mat.allowDownload ? 'Lock Downloads' : 'Allow Download'}
                            </button>
                          )}

                          {mat.allowDownload && (
                            <button
                              type="button"
                              onClick={() =>
                                downloadItemAsTxt({
                                  id: mat.id,
                                  ownerId: profile.uid,
                                  itemType: 'shared',
                                  title: mat.title,
                                  subject: roomMeta.subject,
                                  educationStage: profile.educationStage,
                                  summary: '',
                                  contentMarkdown: mat.contentText,
                                  isFavorite: false,
                                  createdAt: mat.createdAt,
                                  updatedAt: mat.createdAt,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-lg text-[#0F2442] dark:text-slate-200 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" /> Download
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 max-h-40 overflow-y-auto whitespace-pre-wrap">
                        {mat.contentText}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {workspaceTab === 'ai' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
                  In-Room AI Study Assistant
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Collaborate with Gemini without leaving the room: generate group notes, ask Ask
                  AI, run a group quiz, or open flashcards.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder={`Ask or enter a ${roomMeta.subject} topic for the room...`}
                  className="flex-1 min-w-[220px] px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleInRoomAiAction('ask')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0D9488] text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Ask AI Tutor
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleInRoomAiAction('notes')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5" /> Generate Group Notes
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleInRoomAiAction('quiz')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#4B5D2A] text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" /> Group Quiz
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleInRoomAiAction('flashcards')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F2442] dark:bg-slate-700 text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <Layers className="w-3.5 h-3.5" /> Open Flashcards
                </button>
              </div>

              {aiLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1D63DC]" />
                  Preparing collaborative AI content...
                </div>
              )}

              {roomQuiz.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-[#4B5D2A] dark:text-lime-400">
                    Live Group Quiz
                  </p>
                  {roomQuiz.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <p className="text-sm font-semibold text-[#0F2442] dark:text-white">
                        {idx + 1}. {q.question}
                      </p>
                      <div className="grid sm:grid-cols-2 gap-1.5">
                        {(q.options ?? []).map((opt) => {
                          const picked = roomQuizPick[q.id];
                          const isCorrect = opt === q.correctAnswer;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setRoomQuizPick((p) => ({ ...p, [q.id]: opt }))}
                              className={`text-left px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
                                picked
                                  ? isCorrect
                                    ? 'bg-teal-50 dark:bg-teal-950/40 border-[#0D9488] text-[#0F2442] dark:text-teal-200'
                                    : picked === opt
                                    ? 'bg-red-50 dark:bg-red-950/40 border-red-300 text-red-800 dark:text-red-200'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-slate-200'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-[#0F2442] dark:text-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {roomFlashcards.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-[#0F2442] dark:text-white">
                    Group Flashcards
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {roomFlashcards.map((fc, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                      >
                        <p className="text-xs font-bold text-[#0F2442] dark:text-white">
                          {fc.front}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{fc.back}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right 4 cols: Participants + Safety Controls + Room Chat / AI Feed */}
        <div className="lg:col-span-4 space-y-5 min-w-0">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-[#0F2442] dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0D9488]" />
                Participants ({participants.length})
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-[#4B5D2A] dark:text-lime-400" />
                {roomMeta.isPrivate ? 'Private' : 'Open'}
              </span>
            </div>

            <div className="space-y-2">
              {participants.map((p) => (
                <div
                  key={p.uid}
                  className="p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0F2442] dark:text-white">
                      {p.displayName}
                      {p.uid === roomMeta.ownerUid ? ' · Host' : ''}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {p.educationStage}
                    </p>
                  </div>
                  {p.uid !== profile.uid && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Report concern"
                        aria-label={`Report ${p.displayName}`}
                        onClick={() =>
                          sendWs({
                            type: 'room:report',
                            targetUid: p.uid,
                            reason: 'Safety check requested',
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-amber-600 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      {isOwner && (
                        <button
                          type="button"
                          title="Remove from room"
                          aria-label={`Remove ${p.displayName}`}
                          onClick={() => sendWs({ type: 'room:kick', targetUid: p.uid })}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Room Discussion & AI Feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl flex flex-col h-[420px]">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 font-display font-bold text-sm text-[#0F2442] dark:text-white">
              Room Discussion &amp; AI Feed
            </div>
            <div className="flex-1 p-4 space-y-3 overflow-y-auto">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl text-xs ${
                    m.kind === 'ai'
                      ? 'bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200 dark:border-teal-800'
                      : m.kind === 'system'
                      ? 'bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <p className="font-semibold text-[#0F2442] dark:text-white mb-1">
                    {m.senderName}
                  </p>
                  {m.kind === 'ai' ? (
                    <MarkdownView content={m.text} className="text-xs" />
                  ) : (
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{m.text}</p>
                  )}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim()) return;
                sendWs({ type: 'chat:send', kind: 'chat', text: chatInput.trim() });
                setChatInput('');
              }}
              className="p-3 border-t border-slate-200 dark:border-slate-700 flex gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message study group..."
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1D63DC]"
              />
              <button
                type="submit"
                aria-label="Send room message"
                className="p-2 bg-[#1D63DC] text-white rounded-xl hover:bg-[#1752BA] cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
