# Security Specification — The Learning Arena (TLA)

## 1. Data Invariants
- Every document in `/attempts/{attemptId}` is an immutable quiz submission record; updates and deletes are strictly forbidden (`allow update, delete: if false;`).
- Document ID `attemptId` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- Incoming documents must contain the exact 13 required keys (`hasAll` and `hasOnly`) with zero shadow/extra keys.
- No PII (`email`, `phone`, `address`) is stored in `/attempts`. Only classroom display fields (`nickname`, `absen`, `kelas`) within strict string `.size()` limits are permitted.
- Numeric ranges are strictly enforced: `score` in `[0, 100]`, `totalQuestions` in `[1, 40]`, `correctCount` in `[0, totalQuestions]`, `durationSeconds >= 1`.
- `createdAt` must equal `request.time` (server timestamp).
- `subjectBreakdown` list is strictly bounded (`size() >= 1 && size() <= 10`).

## 2. Adversarial ("Dirty Dozen") Payloads Rejected (`PERMISSION_DENIED`)
1. Shadow key injection (`{ ..., isAdmin: true }`) -> Rejected by `hasOnly`.
2. Missing required field (`score` omitted) -> Rejected by `hasAll`.
3. Oversized `nickname` (> 40 chars) -> Rejected by `.size() <= 40`.
4. Score tampering (`score: 150` or `score: -10`) -> Rejected by `score >= 0 && score <= 100`.
5. Impossible correctCount (`correctCount: 50, totalQuestions: 20`) -> Rejected by `correctCount <= totalQuestions`.
6. Client-forged timestamp (`createdAt: "2020-01-01"`) -> Rejected by `createdAt == request.time`.
7. Unbounded `subjectBreakdown` list (11+ items) -> Rejected by `subjectBreakdown.size() <= 10`.
8. Invalid `mode` enum (`mode: "cheat_mode"`) -> Rejected by `mode in ['simulasi_20', 'simulasi_30', 'per_mapel']`.
9. Malicious `attemptId` path injection (> 128 chars or spaces/slashes) -> Rejected by `isValidId(attemptId)`.
10. Score modification after creation (`updateDoc`) -> Rejected by `allow update: if false`.
11. Leaderboard record deletion (`deleteDoc`) -> Rejected by `allow delete: if false`.
12. Unmatched collection write (`/users/hacker` or `/admins/me`) -> Rejected by catch-all `match /{document=**} { allow read, write: if false; }`.
