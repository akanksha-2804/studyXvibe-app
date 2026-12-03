# studyXvibe Firestore Security Specification

## 1. Data Invariants
1. **Owner-Isolated Profiles & PII**: `users/{userId}` and `users/{userId}/private/{docId}` can only be read, created, updated, or deleted by the authenticated, email-verified owner (`request.auth.uid == userId`).
2. **Non-Scrapable Friend & Exact Identity Lookup**: `friendDirectory/{friendCode}` and `userLookups/{lookupId}` forbid `allow list` completely. Single-document `get` is allowed to signed-in users without exposing email PII (`userLookups` uses `uname_<username>` or `email_<sha256>` as key and stores zero email fields). Ownership for writes and deletes requires `uid == request.auth.uid`.
3. **Controlled Friend Requests**: `friendRequests/{requestId}` can only be read or listed by `fromUid` or `toUid`. Creation requires `fromUid == request.auth.uid` and `status == 'pending'`. Only `toUid` can transition `status` from `'pending'` to `'accepted'` or `'declined'`. Either party can delete (cancel pending or remove friend).
4. **Personal Library Isolation**: `libraryItems/{itemId}` strictly binds `ownerId == request.auth.uid` on read, list, create, update, and delete, with immutable `ownerId` and `createdAt`.
5. **Challenge Integrity**: `challenges/{challengeId}` allows access only to `creatorId` or `opponentId`, and locks updates once `status == 'completed'`.
6. **Private Study Room Access**: `studyRooms/{roomId}` enforces `ownerId == request.auth.uid || request.auth.uid in resource.data.allowedUids`, caps `allowedUids.size() <= 16`, and locks ended rooms (`status == 'ended'`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/users/alice`: `auth == null` -> DENIED.
2. Unverified email write on `/libraryItems/item1`: `email_verified == false` -> DENIED.
3. Cross-user read on `/users/alice/private/info` by `bob` -> DENIED.
4. Blanket list query on `/friendDirectory` or `/userLookups` -> DENIED (`allow list: if false`).
5. Identity spoofing / username hijack on `/userLookups/uname_alice` by `bob` -> DENIED (`existing().uid == request.auth.uid` fails on update/delete; `incoming().uid == request.auth.uid` fails on spoof).
6. Ghost/shadow field injection `{ ..., isAdmin: true }` or `{ ..., email: "alice@example.com" }` on `/users/alice` or `/userLookups/uname_alice` -> DENIED (`hasOnly` check rejects extra fields).
7. Mutating immutable `ownerId` on `/libraryItems/item1` update -> DENIED.
8. Client-forged `createdAt` timestamp on `/studyRooms/room1` create (`createdAt != request.time`) -> DENIED.
9. Over-sized `photoUrl` (> 50000 chars) on `/users/alice` or `contentMarkdown` (> 60000 chars) on `/libraryItems` -> DENIED.
10. Invalid document ID containing path-injection characters on `/userLookups/bad..id` or `/studyRooms/bad..id` -> DENIED.
11. Unbounded `allowedUids` array (> 16 members) on `/studyRooms/room1` -> DENIED.
12. Modifying a terminal `'completed'` challenge or `'ended'` study room, or cross-user account deletion of `/users/alice` by `bob` -> DENIED.
