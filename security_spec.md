# AscendX Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: User email addresses are stored exclusively under `/users/{userId}` and can only be read or written by the authenticated owner (`request.auth.uid == userId`) or a verified admin (`bikashmayur@gmail.com` with `email_verified == true`). Public leaderboards read exclusively from PII-free `/publicProfiles/{userId}` where `isPublic == true`.
2. **Master Gate Relational Sync**: Every document under `/users/{userId}/inventory/{cardEntryId}` and `/users/{userId}/hudPresets/{presetId}` requires parent `/users/{userId}` to exist and `request.auth.uid == userId`. Every document under `/clans/{clanId}/members/{memberId}` requires parent `/clans/{clanId}` to exist.
3. **Strict Key & Size Enforcement**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`; every update validates full incoming schema via `isValid[Entity](incoming())` AND allowlists changed fields via `affectedKeys().hasOnly(...)`. Every string has explicit `.size()` bounds.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `ownerId`, `authorId`, `leaderId`, and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on updates.
5. **Terminal State Locking**: Once a `supportTickets/{ticketId}` reaches `status == 'resolved'`, non-admin updates are blocked. Non-admins cannot self-approve `betaSignups` (`status` must be `'waitlisted'` on create) or change `featureRequests.status` to `'shipped'`.
6. **Secure List Queries**: No blanket `allow list: if isSignedIn();`. Private collections (`supportTickets`, `users/{userId}/inventory`, `users/{userId}/hudPresets`) require `resource.data.authorId == request.auth.uid` or owner path match; public directory collections (`publicProfiles`, `clans`, `roadmapVotes`, `featureRequests`) explicitly enforce `resource.data.isPublic == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: Creating `/users/u1` with extra field `isAdmin: true` -> MUST DENY.
2. **Identity Spoofing on Inventory Card**: User `u1` creating `/users/u1/inventory/c1` with `ownerId: "u2"` -> MUST DENY.
3. **Cross-User PII Read**: User `u2` attempting `get` on `/users/u1` -> MUST DENY.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a `supportTicket` -> MUST DENY.
5. **ID Poisoning**: Creating `/supportTickets/<200-char-invalid-id!@#>` -> MUST DENY via `isValidId()`.
6. **Client Timestamp Forgery**: Creating `/publicProfiles/u1` with backdated `createdAt` != `request.time` -> MUST DENY.
7. **Terminal Ticket Tampering**: Author attempting to modify a `supportTicket` whose `existing().status == 'resolved'` -> MUST DENY.
8. **Beta Status Escalation**: User creating `/betaSignups/u1` with `status: 'invited'` -> MUST DENY.
9. **Value Poisoning on Update**: Updating `publicProfiles/u1` allowed key `accentColor` with `"javascript:alert(1)"` -> MUST DENY via hex regex in `isValidPublicProfile`.
10. **Immutable Field Mutation**: Updating `clans/c1` to change `leaderId` or `createdAt` -> MUST DENY.
11. **Oversized String Denial-of-Wallet**: Submitting a `supportTicket` with `message` > 1500 chars -> MUST DENY.
12. **Blanket List Scraping**: Non-owner listing `/supportTickets` without scoping to `authorId == request.auth.uid` -> MUST DENY.
