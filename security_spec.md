# Security Specification — The Learning Arena (TLA)

## 1. Data Invariants
- `/attempts/{attemptId}`:
  - Document ID `attemptId` must match `^[a-zA-Z0-9_\-]+$` (4–128 chars).
  - Incoming documents on create must contain the exact 13 required keys (`hasAll` and `hasOnly`) with zero shadow/extra keys.
  - Updates are forbidden (`allow update: if false;`) to preserve score integrity; deletion is restricted to single validated document IDs (`isValidId(attemptId)`) for teacher leaderboard management.
  - Numeric ranges are strictly enforced: `score` in `[0, 100]`, `totalQuestions` in `[1, 40]`, `correctCount` in `[0, totalQuestions]`, `durationSeconds >= 1`.
  - `createdAt` must equal `request.time`.
  - `subjectBreakdown` list is strictly bounded (`size() >= 1 && size() <= 10`).
- `/kisi_kisi/{subjectId}`:
  - `subjectId` must match `^[a-z_]+$` and belong to the 10 valid Grade 5 subjects.
  - Exact 4 required keys (`subjectId`, `studyTip`, `kisiKisi`, `updatedAt`) enforced via `hasAll` and `hasOnly`.
  - `studyTip` bounded to `[5, 300]` characters; `kisiKisi` list bounded to `[1, 15]` items with `kisiKisi[0]` string `[3, 300]` chars.
  - Updates enforce immutable `subjectId` (`incoming().subjectId == existing().subjectId`) and `affectedKeys().hasOnly(['studyTip', 'kisiKisi', 'updatedAt'])`.
  - `updatedAt` must equal `request.time`.

## 2. Adversarial ("Dirty Dozen") Payloads Rejected (`PERMISSION_DENIED`)
1. Shadow key injection on attempt (`{ ..., isAdmin: true }`) -> Rejected by `hasOnly`.
2. Missing required field (`score` omitted) -> Rejected by `hasAll`.
3. Oversized `nickname` (> 40 chars) -> Rejected by `.size() <= 40`.
4. Score tampering (`score: 150` or `score: -10`) -> Rejected by `score >= 0 && score <= 100`.
5. Impossible correctCount (`correctCount: 50, totalQuestions: 20`) -> Rejected by `correctCount <= totalQuestions`.
6. Client-forged timestamp (`createdAt: "2020-01-01"`) -> Rejected by `createdAt == request.time`.
7. Unbounded `subjectBreakdown` list (11+ items) -> Rejected by `subjectBreakdown.size() <= 10`.
8. Invalid `mode` enum (`mode: "cheat_mode"`) -> Rejected by `mode in ['simulasi_20', 'simulasi_30', 'per_mapel']`.
9. Malicious `attemptId` path injection (> 128 chars or spaces/slashes) -> Rejected by `isValidId(attemptId)`.
10. Score modification after creation (`updateDoc` on `/attempts`) -> Rejected by `allow update: if false`.
11. Invalid `subjectId` or oversized `kisiKisi` list (16+ items) on `/kisi_kisi` -> Rejected by `isValidSubjectKisiKisi`.
12. Unmatched collection write (`/users/hacker` or `/admins/me`) -> Rejected by catch-all `match /{document=**} { allow read, write: if false; }`.
