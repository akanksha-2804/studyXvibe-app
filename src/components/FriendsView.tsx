import React, { useState } from 'react';
import {
  AtSign,
  Check,
  Copy,
  Mail,
  Search,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  FriendRequestRecord,
  LearnerProfile,
  UserLookupProfile,
} from '../types/study';
import { normalizeUsername } from '../utils/learningLogic';
import { UserAvatar } from './UserAvatar';

interface FriendsViewProps {
  profile: LearnerProfile;
  userEmail?: string;
  incomingRequests: FriendRequestRecord[];
  outgoingRequests: FriendRequestRecord[];
  onLookupByEmail: (email: string) => Promise<UserLookupProfile | null>;
  onLookupByUsername: (username: string) => Promise<UserLookupProfile | null>;
  onLookupFriendCode: (code: string) => Promise<UserLookupProfile | null>;
  onSendFriendRequest: (target: UserLookupProfile) => Promise<void>;
  onRespondRequest: (requestId: string, decision: 'accepted' | 'declined') => Promise<void>;
  onRemoveOrCancelRequest: (requestId: string) => Promise<void>;
  onInviteFriendToStudyRoom: (friendUid: string, friendName: string) => void;
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  profile,
  userEmail = '',
  incomingRequests,
  outgoingRequests,
  onLookupByEmail,
  onLookupByUsername,
  onLookupFriendCode,
  onSendFriendRequest,
  onRespondRequest,
  onRemoveOrCancelRequest,
  onInviteFriendToStudyRoom,
}) => {
  const [searchMode, setSearchMode] = useState<'email' | 'username' | 'code'>('email');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundUser, setFoundUser] = useState<UserLookupProfile | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedUsername, setCopiedUsername] = useState(false);

  const acceptedFriends = [
    ...incomingRequests
      .filter((r) => r.status === 'accepted')
      .map((r) => ({
        requestId: r.id,
        uid: r.fromUid,
        name: r.fromName,
        username: r.fromUsername || '',
        photoUrl: r.fromPhotoUrl,
        code: r.fromCode,
      })),
    ...outgoingRequests
      .filter((r) => r.status === 'accepted')
      .map((r) => ({
        requestId: r.id,
        uid: r.toUid,
        name: r.toName,
        username: r.toUsername || '',
        photoUrl: r.toPhotoUrl,
        code: r.toCode,
      })),
  ];

  const pendingIncoming = incomingRequests.filter((r) => r.status === 'pending');
  const pendingOutgoing = outgoingRequests.filter((r) => r.status === 'pending');

  const getRelationStatus = (targetUid: string): 'friend' | 'pending' | 'none' => {
    if (acceptedFriends.some((f) => f.uid === targetUid)) return 'friend';
    if (
      pendingIncoming.some((r) => r.fromUid === targetUid) ||
      pendingOutgoing.some((r) => r.toUid === targetUid)
    ) {
      return 'pending';
    }
    return 'none';
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setFoundUser(null);
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    if (searchMode === 'email') {
      const cleanEmail = trimmed.toLowerCase();
      if (!cleanEmail.includes('@')) {
        setFeedback('Please enter a valid email address.');
        return;
      }
      if (userEmail && cleanEmail === userEmail.trim().toLowerCase()) {
        setFeedback('That is your own email address.');
        return;
      }
      setSearching(true);
      try {
        const match = await onLookupByEmail(cleanEmail);
        if (!match) {
          setFeedback('No learner account matches that exact email address.');
        } else {
          setFoundUser(match);
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Unable to search by email.');
      } finally {
        setSearching(false);
      }
      return;
    }

    if (searchMode === 'username') {
      const cleanUsername = normalizeUsername(trimmed);
      if (cleanUsername.length < 3) {
        setFeedback('Enter at least 3 characters of their @username.');
        return;
      }
      if (cleanUsername === profile.username) {
        setFeedback('That is your own @username. Share it with friends so they can add you.');
        return;
      }
      setSearching(true);
      try {
        const match = await onLookupByUsername(cleanUsername);
        if (!match) {
          setFeedback(`No learner found with username @${cleanUsername}.`);
        } else {
          setFoundUser(match);
        }
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : 'Unable to search by username.');
      } finally {
        setSearching(false);
      }
      return;
    }

    const cleanCode = trimmed.toUpperCase();
    if (cleanCode === profile.friendCode) {
      setFeedback('That is your own friend code.');
      return;
    }
    setSearching(true);
    try {
      const match = await onLookupFriendCode(cleanCode);
      if (!match) {
        setFeedback('No learner found with that friend code.');
      } else {
        setFoundUser(match);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to look up friend code.');
    } finally {
      setSearching(false);
    }
  };

  const handleCopyUsername = async () => {
    await navigator.clipboard.writeText(`@${profile.username}`);
    setCopiedUsername(true);
    setTimeout(() => setCopiedUsername(false), 1800);
  };

  const foundRelation = foundUser ? getRelationStatus(foundUser.uid) : 'none';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F2442] dark:text-white">
            Friends &amp; Social Learning
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Find study friends securely by exact Email Address or @username—private info stays
            protected.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 flex items-center gap-3">
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Your Username</p>
            <p className="font-mono text-sm font-bold text-[#0D9488] dark:text-teal-300">
              @{profile.username}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyUsername}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 rounded-lg text-[#0F2442] dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            {copiedUsername ? (
              <Check className="w-3.5 h-3.5 text-[#0D9488]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedUsername ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Search by Email or Username + Pending Requests */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1D63DC] via-[#0D9488] to-[#F59E0B]" />
            <div className="p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
              Add a Study Friend
            </h2>

            {/* Search Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setSearchMode('email');
                  setSearchQuery('');
                  setFoundUser(null);
                  setFeedback(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  searchMode === 'email'
                    ? 'bg-white dark:bg-slate-900 text-[#0F2442] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-[#1D63DC]" />
                Email Address
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchMode('username');
                  setSearchQuery('');
                  setFoundUser(null);
                  setFeedback(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  searchMode === 'username'
                    ? 'bg-white dark:bg-slate-900 text-[#0F2442] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <AtSign className="w-3.5 h-3.5 text-[#0D9488]" />
                Username
              </button>
            </div>

            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type={searchMode === 'email' ? 'email' : 'text'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    searchMode === 'email'
                      ? 'friend@example.com'
                      : searchMode === 'username'
                      ? '@username (e.g. ananya_cs)'
                      : 'MAYA-1001'
                  }
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0F2442] dark:text-white rounded-xl focus:outline-none focus:border-[#1D63DC]"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-4 py-2 bg-[#1D63DC] text-white text-xs font-semibold rounded-xl hover:bg-[#1752BA] cursor-pointer whitespace-nowrap"
              >
                {searching ? 'Finding...' : 'Search'}
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                {searchMode === 'email'
                  ? 'Exact email lookup (email addresses remain hidden)'
                  : searchMode === 'username'
                  ? 'Exact @username lookup'
                  : `Your Friend Code: ${profile.friendCode}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchMode(searchMode === 'code' ? 'email' : 'code');
                  setSearchQuery('');
                  setFoundUser(null);
                  setFeedback(null);
                }}
                className="font-semibold text-[#1D63DC] dark:text-sky-400 hover:underline cursor-pointer"
              >
                {searchMode === 'code' ? 'Back to Email' : 'Use Friend Code'}
              </button>
            </div>

            {feedback && (
              <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                {feedback}
              </p>
            )}

            {foundUser && (
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar
                    name={foundUser.displayName}
                    photoUrl={foundUser.photoUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0F2442] dark:text-white truncate">
                      {foundUser.displayName}
                    </p>
                    <p className="text-xs text-[#0D9488] dark:text-teal-300 font-mono truncate">
                      @{foundUser.username}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {foundUser.educationStage}
                    </p>
                  </div>
                </div>

                {foundRelation === 'friend' ? (
                  <span className="px-3 py-1.5 bg-teal-50 dark:bg-teal-950/50 text-[#0D9488] dark:text-teal-300 text-xs font-semibold rounded-lg shrink-0">
                    Friends
                  </span>
                ) : foundRelation === 'pending' ? (
                  <span className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-xs font-semibold rounded-lg shrink-0">
                    Pending
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await onSendFriendRequest(foundUser);
                      setFeedback(`Friend request sent to ${foundUser.displayName}.`);
                      setFoundUser(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0D9488] text-white text-xs font-semibold rounded-lg hover:bg-teal-700 cursor-pointer shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add Friend
                  </button>
                )}
              </div>
            )}
            </div>
          </div>

          {/* Pending Requests */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white">
              Friend Requests
            </h2>
            {pendingIncoming.length === 0 && pendingOutgoing.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No pending friend requests right now.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingIncoming.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar name={req.fromName} photoUrl={req.fromPhotoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F2442] dark:text-white truncate">
                          {req.fromName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                          {req.fromUsername ? `@${req.fromUsername}` : req.fromCode}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.id, 'accepted')}
                        className="px-3 py-1.5 bg-[#0D9488] text-white text-xs font-semibold rounded-lg hover:bg-teal-700 cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        aria-label={`Decline ${req.fromName}`}
                        onClick={() => onRespondRequest(req.id, 'declined')}
                        className="p-1.5 border border-slate-200 dark:border-slate-600 rounded-lg text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {pendingOutgoing.map((req) => (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar name={req.toName} photoUrl={req.toPhotoUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F2442] dark:text-white truncate">
                          Sent to {req.toName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {req.toUsername ? `@${req.toUsername}` : req.toCode}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveOrCancelRequest(req.id)}
                      className="px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 rounded-lg hover:bg-white dark:hover:bg-slate-700 cursor-pointer shrink-0"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Connected Friends Circle */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0D9488] via-[#4B5D2A] to-[#E11D48]" />
          <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0F2442] dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0D9488]" />
              Your Study Circle ({acceptedFriends.length})
            </h2>
          </div>

          {acceptedFriends.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="font-display font-bold text-sm text-[#0F2442] dark:text-white">
                No connected friends yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Search by a classmate&apos;s email address or @username ({`@${profile.username}`})
                to connect and study together.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {acceptedFriends.map((friend) => (
                <div
                  key={friend.uid}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar name={friend.name} photoUrl={friend.photoUrl} size="md" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0F2442] dark:text-white truncate">
                        {friend.name}
                      </p>
                      <p className="text-xs text-[#0D9488] dark:text-teal-300 font-mono truncate">
                        {friend.username ? `@${friend.username}` : friend.code}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInviteFriendToStudyRoom(friend.uid, friend.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1D63DC] text-white text-xs font-semibold rounded-lg hover:bg-[#1752BA] cursor-pointer whitespace-nowrap"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Invite
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${friend.name}`}
                      onClick={() => onRemoveOrCancelRequest(friend.requestId)}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
