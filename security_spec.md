# Saaf Karachi — Firestore Security Specification

## 1. Data Invariants
1. **No Self-Assigned Privileges**: A user registering via `/users/{uid}` may ONLY create a profile with `role == 'CITIZEN'` and `accountStatus == 'ACTIVE'`, and `uid == request.auth.uid`. Never `ADMIN`, `DRIVER`, or `VOLUNTEER`.
2. **No Plaintext Passwords**: `password` is strictly forbidden in `/users/{uid}` via `hasOnly(...)` allowlists.
3. **No Base64 Blobs in Firestore**: All `imageURL`, `beforeImageURL`, `afterImageURL`, and `photoURL` fields must match `^(https://|/src/assets/).*` and `size() <= 1000`.
4. **PII Isolation**: `/users/{uid}` (email, phone) is readable only by the owner (`uid == request.auth.uid`) or `isAdmin()`. Public collector dispatch coordinates live separately in `/driverProfiles/{uid}` with zero email/phone fields.
5. **Bootstrapped Admin Verification**: Admin email fallback strictly requires `request.auth.token.email == 'bilalshakeelm@gmail.com' && request.auth.token.email_verified == true`.
6. **Master Gate & Existence Checks**: `/reports/{reportId}/events/{eventId}` requires the parent `/reports/{reportId}` to exist and verifies caller role/ownership on the parent report. `/cleanups/{cleanupId}` requires `reportId` to exist.
7. **Terminal State Locking**: Once a report reaches `COMPLETED` or `INVALID`, or a trip reaches `COMPLETED` or `CANCELLED`, non-admins cannot mutate it.
8. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on create; all `updatedAt` fields must equal `request.time` on create/update; `createdAt` and ownership UIDs are immutable after creation.
9. **Scoped Lists**: No blanket `allow list: if isSignedIn()` on PII or private collections (`/users`, `/notifications`, `/trips`, `/reports`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Assigned Admin (`users/u1` create)**: `{ uid: "u1", role: "ADMIN", ... }` → DENIED.
2. **Self-Assigned Driver (`users/u1` create)**: `{ uid: "u1", role: "DRIVER", ... }` → DENIED.
3. **Shadow Password Field (`users/u1` create)**: `{ uid: "u1", role: "CITIZEN", password: "secret", ... }` → DENIED.
4. **Cross-User PII Read (`users/u2` get by `u1`)**: Non-owner, non-admin GET on `/users/u2` → DENIED.
5. **Unverified Admin Email Spoof**: Token `{ email: "bilalshakeelm@gmail.com", email_verified: false }` accessing `/admins` → DENIED.
6. **Base64 Image Poisoning (`reports/r1` create)**: `{ imageURL: "data:image/png;base64,iVBOR...", ... }` → DENIED.
7. **Identity Spoofing on Report (`reports/r1` create by `u1`)**: `{ reportedBy: "victim-uid", ... }` → DENIED.
8. **Path ID Poisoning (`reports/<200-char-invalid$id>`)**: Create with invalid characters or length > 128 → DENIED.
9. **Terminal State Reopen (`reports/r1` update)**: Non-admin changing `status: "COMPLETED"` back to `"PENDING"` → DENIED.
10. **Value Poisoning on Update (`notifications/n1` update)**: Changing whitelisted `read` to `"yes"` (string) instead of boolean → DENIED.
11. **Shadow Field Injection on Notification Update (`notifications/n1`)**: Adding `{ read: true, isVerified: true }` → DENIED.
12. **Client-Forged Timestamp (`reports/r1` create)**: `{ createdAt: "2020-01-01T00:00:00Z" }` instead of `request.time` → DENIED.
