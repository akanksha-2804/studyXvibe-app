import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  FriendRequestRecord,
  LearnerProfile,
  LibraryItem,
  StudyChallenge,
  StudyRoomSummary,
  ThemeMode,
  UserLookupProfile,
} from '../types/study';
import {
  generateDefaultUsername,
  isValidUsername,
  MAX_AVATAR_DATA_URL_LENGTH,
  normalizeUsername,
  sha256Hex,
} from '../utils/learningLogic';
import { db, handleFirestoreError, OperationType } from './firebaseClient';

function toIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export async function fetchUserProfile(uid: string): Promise<LearnerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const displayName = String(d.displayName || 'Learner');
    const username =
      typeof d.username === 'string' && isValidUsername(d.username)
        ? d.username
        : generateDefaultUsername(displayName, uid);
    const themeMode: ThemeMode = d.themeMode === 'dark' ? 'dark' : 'light';

    return {
      uid: d.uid,
      displayName,
      username,
      photoUrl: typeof d.photoUrl === 'string' && d.photoUrl.length > 0 ? d.photoUrl : undefined,
      themeMode,
      friendCode: d.friendCode,
      educationCategory: d.educationCategory,
      educationStage: d.educationStage,
      streamOrCourse: d.streamOrCourse ?? '',
      boardOrSemester: d.boardOrSemester ?? '',
      subjects: Array.isArray(d.subjects) ? d.subjects : [],
      interests: Array.isArray(d.interests) ? d.interests : [],
      xp: Number(d.xp ?? 0),
      streakDays: Number(d.streakDays ?? 1),
      dailyGoalMinutes: Number(d.dailyGoalMinutes ?? 30),
      dailyProgressMinutes: Number(d.dailyProgressMinutes ?? 0),
      completedTopics: Number(d.completedTopics ?? 0),
      sessionsJoined: Number(d.sessionsJoined ?? 0),
      badges: Array.isArray(d.badges) ? d.badges : [],
      isMinorSafeMode: Boolean(d.isMinorSafeMode),
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function checkUsernameAvailability(
  rawUsername: string,
  currentUid?: string,
): Promise<{ available: boolean; normalized: string }> {
  const normalized = normalizeUsername(rawUsername);
  if (!isValidUsername(normalized)) {
    return { available: false, normalized };
  }
  const lookupId = `uname_${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'userLookups', lookupId));
    if (!snap.exists()) {
      return { available: true, normalized };
    }
    const existingUid = snap.data()?.uid;
    return { available: Boolean(currentUid && existingUid === currentUid), normalized };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userLookups/${lookupId}`);
  }
}

export async function saveUserProfile(
  profile: LearnerProfile,
  email: string,
  acceptedTerms: boolean,
  isNew: boolean,
  previousUsername?: string,
): Promise<void> {
  const userPath = `users/${profile.uid}`;
  const cleanUsername = isValidUsername(profile.username)
    ? profile.username
    : generateDefaultUsername(profile.displayName, profile.uid);
  const cleanPhotoUrl = (profile.photoUrl ?? '').slice(0, MAX_AVATAR_DATA_URL_LENGTH);
  const themeMode: ThemeMode = profile.themeMode === 'dark' ? 'dark' : 'light';

  try {
    if (isNew) {
      await setDoc(doc(db, 'users', profile.uid), {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 80),
        username: cleanUsername,
        photoUrl: cleanPhotoUrl,
        themeMode,
        friendCode: profile.friendCode,
        educationCategory: profile.educationCategory,
        educationStage: profile.educationStage,
        streamOrCourse: (profile.streamOrCourse ?? '').slice(0, 120),
        boardOrSemester: (profile.boardOrSemester ?? '').slice(0, 80),
        subjects: (profile.subjects ?? []).slice(0, 12),
        interests: (profile.interests ?? []).slice(0, 12),
        xp: profile.xp,
        streakDays: profile.streakDays,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        dailyProgressMinutes: profile.dailyProgressMinutes,
        completedTopics: profile.completedTopics,
        sessionsJoined: profile.sessionsJoined,
        badges: (profile.badges ?? []).slice(0, 24),
        isMinorSafeMode: profile.isMinorSafeMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'users', profile.uid, 'private', 'info'), {
        uid: profile.uid,
        email: (email || `${profile.uid}@studyxvibe.local`).slice(0, 160),
        acceptedTerms,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', profile.uid), {
        displayName: profile.displayName.slice(0, 80),
        username: cleanUsername,
        photoUrl: cleanPhotoUrl,
        themeMode,
        educationCategory: profile.educationCategory,
        educationStage: profile.educationStage,
        streamOrCourse: (profile.streamOrCourse ?? '').slice(0, 120),
        boardOrSemester: (profile.boardOrSemester ?? '').slice(0, 80),
        subjects: (profile.subjects ?? []).slice(0, 12),
        interests: (profile.interests ?? []).slice(0, 12),
        xp: profile.xp,
        streakDays: profile.streakDays,
        dailyGoalMinutes: profile.dailyGoalMinutes,
        dailyProgressMinutes: profile.dailyProgressMinutes,
        completedTopics: profile.completedTopics,
        sessionsJoined: profile.sessionsJoined,
        badges: (profile.badges ?? []).slice(0, 24),
        isMinorSafeMode: profile.isMinorSafeMode,
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(
      doc(db, 'friendDirectory', profile.friendCode),
      {
        uid: profile.uid,
        friendCode: profile.friendCode,
        username: cleanUsername,
        displayName: profile.displayName.slice(0, 80),
        educationStage: profile.educationStage,
        photoUrl: cleanPhotoUrl,
        isMinorSafeMode: profile.isMinorSafeMode,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    const lookupPayload = {
      uid: profile.uid,
      username: cleanUsername,
      friendCode: profile.friendCode,
      displayName: profile.displayName.slice(0, 80),
      educationStage: profile.educationStage,
      photoUrl: cleanPhotoUrl,
      isMinorSafeMode: profile.isMinorSafeMode,
      updatedAt: serverTimestamp(),
    };

    const unameId = `uname_${cleanUsername}`;
    await setDoc(
      doc(db, 'userLookups', unameId),
      { lookupId: unameId, ...lookupPayload },
      { merge: true },
    );

    if (previousUsername && previousUsername !== cleanUsername && isValidUsername(previousUsername)) {
      await deleteDoc(doc(db, 'userLookups', `uname_${previousUsername}`)).catch(() => {});
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.includes('@')) {
      const emailHash = await sha256Hex(cleanEmail);
      const emailLookupId = `email_${emailHash}`;
      await setDoc(
        doc(db, 'userLookups', emailLookupId),
        { lookupId: emailLookupId, ...lookupPayload },
        { merge: true },
      );
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, userPath);
  }
}

export function subscribeLibraryItems(
  uid: string,
  onData: (items: LibraryItem[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'libraryItems'),
    where('ownerId', '==', uid),
    orderBy('updatedAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: LibraryItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: d.id,
          ownerId: d.ownerId,
          itemType: d.itemType,
          title: d.title,
          subject: d.subject,
          educationStage: d.educationStage ?? '',
          summary: d.summary ?? '',
          contentMarkdown: d.contentMarkdown,
          isFavorite: Boolean(d.isFavorite),
          createdAt: toIso(d.createdAt),
          updatedAt: toIso(d.updatedAt),
        };
      });
      onData(rows);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'libraryItems');
    },
  );
}

export async function createLibraryItem(item: LibraryItem): Promise<void> {
  const path = `libraryItems/${item.id}`;
  try {
    await setDoc(doc(db, 'libraryItems', item.id), {
      id: item.id,
      ownerId: item.ownerId,
      itemType: item.itemType,
      title: item.title.slice(0, 160),
      subject: item.subject.slice(0, 80),
      educationStage: item.educationStage.slice(0, 80),
      summary: item.summary.slice(0, 400),
      contentMarkdown: item.contentMarkdown.slice(0, 60000),
      isFavorite: item.isFavorite,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateLibraryItemFields(
  itemId: string,
  patch: Partial<Pick<LibraryItem, 'title' | 'subject' | 'isFavorite' | 'contentMarkdown'>>,
): Promise<void> {
  const path = `libraryItems/${itemId}`;
  try {
    await updateDoc(doc(db, 'libraryItems', itemId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeLibraryItem(itemId: string): Promise<void> {
  const path = `libraryItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'libraryItems', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function mapLookupData(d: Record<string, unknown>): UserLookupProfile {
  const displayName = String(d.displayName || 'Learner');
  const uid = String(d.uid || '');
  const username =
    typeof d.username === 'string' && d.username.length >= 3
      ? d.username
      : generateDefaultUsername(displayName, uid);
  return {
    uid,
    username,
    friendCode: String(d.friendCode || ''),
    displayName,
    educationStage: String(d.educationStage || ''),
    photoUrl: typeof d.photoUrl === 'string' && d.photoUrl.length > 0 ? d.photoUrl : undefined,
    isMinorSafeMode: Boolean(d.isMinorSafeMode),
  };
}

export async function lookupFriendByCode(friendCode: string): Promise<UserLookupProfile | null> {
  const cleanCode = friendCode.trim().toUpperCase();
  if (!cleanCode) return null;
  const path = `friendDirectory/${cleanCode}`;
  try {
    const snap = await getDoc(doc(db, 'friendDirectory', cleanCode));
    if (!snap.exists()) return null;
    return mapLookupData(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function lookupUserByUsername(rawUsername: string): Promise<UserLookupProfile | null> {
  const clean = normalizeUsername(rawUsername);
  if (!isValidUsername(clean)) return null;
  const lookupId = `uname_${clean}`;
  const path = `userLookups/${lookupId}`;
  try {
    const snap = await getDoc(doc(db, 'userLookups', lookupId));
    if (!snap.exists()) return null;
    return mapLookupData(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function lookupUserByEmail(rawEmail: string): Promise<UserLookupProfile | null> {
  const cleanEmail = rawEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) return null;
  const emailHash = await sha256Hex(cleanEmail);
  const lookupId = `email_${emailHash}`;
  const path = `userLookups/${lookupId}`;
  try {
    const snap = await getDoc(doc(db, 'userLookups', lookupId));
    if (!snap.exists()) return null;
    return mapLookupData(snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export function subscribeFriendRequests(
  uid: string,
  onData: (incoming: FriendRequestRecord[], outgoing: FriendRequestRecord[]) => void,
): Unsubscribe {
  const incomingQ = query(collection(db, 'friendRequests'), where('toUid', '==', uid));
  const outgoingQ = query(collection(db, 'friendRequests'), where('fromUid', '==', uid));

  let incomingRows: FriendRequestRecord[] = [];
  let outgoingRows: FriendRequestRecord[] = [];

  const emit = () => onData(incomingRows, outgoingRows);

  const mapReq = (d: Record<string, unknown>): FriendRequestRecord => ({
    id: String(d.id),
    fromUid: String(d.fromUid),
    fromName: String(d.fromName),
    fromUsername: typeof d.fromUsername === 'string' && d.fromUsername ? d.fromUsername : undefined,
    fromPhotoUrl: typeof d.fromPhotoUrl === 'string' && d.fromPhotoUrl ? d.fromPhotoUrl : undefined,
    fromCode: String(d.fromCode),
    toUid: String(d.toUid),
    toName: String(d.toName),
    toUsername: typeof d.toUsername === 'string' && d.toUsername ? d.toUsername : undefined,
    toPhotoUrl: typeof d.toPhotoUrl === 'string' && d.toPhotoUrl ? d.toPhotoUrl : undefined,
    toCode: String(d.toCode),
    status: d.status as 'pending' | 'accepted' | 'declined',
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  });

  const unsubIn = onSnapshot(
    incomingQ,
    (snap) => {
      incomingRows = snap.docs.map((docSnap) => mapReq(docSnap.data()));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests'),
  );

  const unsubOut = onSnapshot(
    outgoingQ,
    (snap) => {
      outgoingRows = snap.docs.map((docSnap) => mapReq(docSnap.data()));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests'),
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export async function sendFriendRequestDoc(payload: {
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
}): Promise<void> {
  const path = `friendRequests/${payload.id}`;
  try {
    const docData: Record<string, unknown> = {
      id: payload.id,
      fromUid: payload.fromUid,
      fromName: payload.fromName.slice(0, 80),
      fromCode: payload.fromCode,
      toUid: payload.toUid,
      toName: payload.toName.slice(0, 80),
      toCode: payload.toCode,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.fromUsername) docData.fromUsername = payload.fromUsername.slice(0, 24);
    if (payload.toUsername) docData.toUsername = payload.toUsername.slice(0, 24);
    if (payload.fromPhotoUrl) {
      docData.fromPhotoUrl = payload.fromPhotoUrl.slice(0, MAX_AVATAR_DATA_URL_LENGTH);
    }
    if (payload.toPhotoUrl) {
      docData.toPhotoUrl = payload.toPhotoUrl.slice(0, MAX_AVATAR_DATA_URL_LENGTH);
    }
    await setDoc(doc(db, 'friendRequests', payload.id), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function respondFriendRequestDoc(
  requestId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeOrCancelFriendRequestDoc(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeStudyRooms(
  uid: string,
  onData: (rooms: StudyRoomSummary[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'studyRooms'),
    where('allowedUids', 'array-contains', uid),
    orderBy('updatedAt', 'desc'),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            roomCode: d.roomCode,
            ownerId: d.ownerId,
            ownerName: d.ownerName,
            title: d.title,
            subject: d.subject,
            durationMinutes: Number(d.durationMinutes ?? 45),
            isPrivate: Boolean(d.isPrivate),
            allowedUids: Array.isArray(d.allowedUids) ? d.allowedUids : [],
            status: d.status,
            createdAt: toIso(d.createdAt),
            updatedAt: toIso(d.updatedAt),
          };
        }),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'studyRooms'),
  );
}

export async function createStudyRoomDoc(room: StudyRoomSummary): Promise<void> {
  const path = `studyRooms/${room.id}`;
  try {
    await setDoc(doc(db, 'studyRooms', room.id), {
      id: room.id,
      roomCode: room.roomCode,
      ownerId: room.ownerId,
      ownerName: room.ownerName.slice(0, 80),
      title: room.title.slice(0, 120),
      subject: room.subject.slice(0, 80),
      durationMinutes: room.durationMinutes,
      isPrivate: room.isPrivate,
      allowedUids: room.allowedUids.slice(0, 16),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function inviteFriendToRoomDoc(roomId: string, allowedUids: string[]): Promise<void> {
  const path = `studyRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'studyRooms', roomId), {
      allowedUids: allowedUids.slice(0, 16),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeChallenges(
  uid: string,
  onData: (challenges: StudyChallenge[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'challenges'), where('creatorId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            creatorId: d.creatorId,
            creatorName: d.creatorName,
            opponentId: d.opponentId,
            opponentName: d.opponentName,
            subject: d.subject,
            topic: d.topic,
            creatorScore: Number(d.creatorScore ?? 0),
            opponentScore: d.opponentScore !== undefined ? Number(d.opponentScore) : undefined,
            totalQuestions: Number(d.totalQuestions ?? 5),
            status: d.status,
            createdAt: toIso(d.createdAt),
            updatedAt: toIso(d.updatedAt),
          };
        }),
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'challenges'),
  );
}

export async function createChallengeDoc(challenge: StudyChallenge): Promise<void> {
  const path = `challenges/${challenge.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: challenge.id,
      creatorId: challenge.creatorId,
      creatorName: challenge.creatorName.slice(0, 80),
      subject: challenge.subject.slice(0, 80),
      topic: challenge.topic.slice(0, 120),
      creatorScore: challenge.creatorScore,
      totalQuestions: challenge.totalQuestions,
      status: challenge.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (challenge.opponentId) payload.opponentId = challenge.opponentId;
    if (challenge.opponentName) payload.opponentName = challenge.opponentName.slice(0, 80);
    await setDoc(doc(db, 'challenges', challenge.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAllUserAccountData(
  uid: string,
  email: string,
  profile?: LearnerProfile | null,
): Promise<void> {
  // Best-effort cleanup of owned user data before Firebase Auth account deletion
  const safeDelete = async (ref: ReturnType<typeof doc>) => {
    try {
      await deleteDoc(ref);
    } catch {
      // Ignore missing or already deleted docs
    }
  };

  try {
    const libSnap = await getDocs(query(collection(db, 'libraryItems'), where('ownerId', '==', uid)));
    await Promise.all(libSnap.docs.map((d) => safeDelete(d.ref)));

    const reqFromSnap = await getDocs(query(collection(db, 'friendRequests'), where('fromUid', '==', uid)));
    const reqToSnap = await getDocs(query(collection(db, 'friendRequests'), where('toUid', '==', uid)));
    await Promise.all([
      ...reqFromSnap.docs.map((d) => safeDelete(d.ref)),
      ...reqToSnap.docs.map((d) => safeDelete(d.ref)),
    ]);

    const roomsSnap = await getDocs(query(collection(db, 'studyRooms'), where('ownerId', '==', uid)));
    await Promise.all(roomsSnap.docs.map((d) => safeDelete(d.ref)));

    const challengesSnap = await getDocs(query(collection(db, 'challenges'), where('creatorId', '==', uid)));
    await Promise.all(challengesSnap.docs.map((d) => safeDelete(d.ref)));
  } catch {
    // Continue to direct user docs cleanup
  }

  if (profile?.friendCode) {
    await safeDelete(doc(db, 'friendDirectory', profile.friendCode));
  }
  if (profile?.username && isValidUsername(profile.username)) {
    await safeDelete(doc(db, 'userLookups', `uname_${profile.username}`));
  }
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail.includes('@')) {
    const hash = await sha256Hex(cleanEmail);
    await safeDelete(doc(db, 'userLookups', `email_${hash}`));
  }
  await safeDelete(doc(db, 'users', uid, 'private', 'info'));
  await safeDelete(doc(db, 'users', uid));
}
