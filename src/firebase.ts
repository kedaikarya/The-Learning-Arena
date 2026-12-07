import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { QuizAttempt, SubjectId } from './types';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 8 },
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function verifyFirestoreConfigViaRest(): Promise<'valid' | 'invalid' | 'unreachable'> {
  if (typeof fetch !== 'function') return 'unreachable';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseConfig.projectId
    )}/databases/${encodeURIComponent(
      firebaseConfig.firestoreDatabaseId
    )}/documents/test/connection?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    // 200 or 403 (PERMISSION_DENIED) confirms the project, database, and API key exist and are reachable
    if (res.ok || res.status === 403) return 'valid';
    if (res.status === 400 || res.status === 404) return 'invalid';
    return 'unreachable';
  } catch {
    return 'unreachable';
  }
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      // Retry once after allowing Firestore WebChannel auto-detection/backoff to settle
      await new Promise((resolve) => setTimeout(resolve, 2500));
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (retryError) {
        if (
          retryError instanceof Error &&
          retryError.message.includes('the client is offline') &&
          (typeof navigator === 'undefined' || navigator.onLine !== false)
        ) {
          const restStatus = await verifyFirestoreConfigViaRest();
          if (restStatus === 'invalid') {
            console.error('Please check your Firebase configuration.');
          }
        }
      }
    }
  }
}
testConnection();

const ATTEMPTS_COLLECTION = 'attempts';
const KISI_KISI_COLLECTION = 'kisi_kisi';

export interface SubjectKisiKisiOverride {
  subjectId: SubjectId;
  studyTip: string;
  kisiKisi: string[];
}

export async function fetchLeaderboardFromFirestore(): Promise<QuizAttempt[]> {
  try {
    const q = query(
      collection(db, ATTEMPTS_COLLECTION),
      orderBy('score', 'desc'),
      limit(200)
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => d.data() as QuizAttempt);
    return items.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
      return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ATTEMPTS_COLLECTION);
  }
}

export async function fetchHistoryFromFirestore(): Promise<QuizAttempt[]> {
  try {
    const q = query(
      collection(db, ATTEMPTS_COLLECTION),
      orderBy('completedAt', 'desc'),
      limit(150)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => d.data() as QuizAttempt);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ATTEMPTS_COLLECTION);
  }
}

export async function saveAttemptToFirestore(attempt: QuizAttempt): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `tla-${Date.now()}`;
  const docPath = `${ATTEMPTS_COLLECTION}/${safeId}`;

  const totalQuestions = Math.max(1, Math.min(40, Math.round(attempt.totalQuestions)));
  const correctCount = Math.max(0, Math.min(totalQuestions, Math.round(attempt.correctCount)));
  const score = Math.max(0, Math.min(100, Math.round(attempt.score)));
  const durationSeconds = Math.max(1, Math.min(86400, Math.round(attempt.durationSeconds)));

  const breakdown = (attempt.subjectBreakdown || []).slice(0, 10).map((b) => ({
    subjectId: b.subjectId,
    subjectName: b.subjectName,
    correct: b.correct,
    total: b.total,
    percentage: b.percentage,
  }));

  const payload = {
    id: safeId,
    nickname: attempt.nickname.trim().slice(0, 40) || 'Siswa',
    absen: attempt.absen.trim().slice(0, 10) || '1',
    kelas: attempt.kelas.trim().slice(0, 20) || '5A',
    mode: attempt.mode,
    modeLabel: attempt.modeLabel.trim().slice(0, 60) || 'Simulasi TLA',
    score,
    correctCount,
    totalQuestions,
    durationSeconds,
    completedAt: attempt.completedAt.slice(0, 40),
    createdAt: serverTimestamp(),
    subjectBreakdown: breakdown,
  };

  try {
    await setDoc(doc(db, ATTEMPTS_COLLECTION, safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function deleteAttemptFromFirestore(attemptId: string): Promise<void> {
  const safeId = attemptId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeId || safeId.length < 4) return;
  const docPath = `${ATTEMPTS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, ATTEMPTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function deleteAttemptsBatchFromFirestore(attemptIds: string[]): Promise<void> {
  const safeIds = Array.from(
    new Set(
      attemptIds
        .map((id) => id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128))
        .filter((id) => id.length >= 4)
    )
  );
  if (safeIds.length === 0) return;

  try {
    for (let i = 0; i < safeIds.length; i += 400) {
      const chunk = safeIds.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, ATTEMPTS_COLLECTION, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ATTEMPTS_COLLECTION);
  }
}

export async function deleteAllAttemptsFromFirestore(): Promise<void> {
  try {
    while (true) {
      const q = query(collection(db, ATTEMPTS_COLLECTION), limit(200));
      const snapshot = await getDocs(q);
      if (snapshot.empty) break;

      const batch = writeBatch(db);
      snapshot.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();

      if (snapshot.size < 200) break;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ATTEMPTS_COLLECTION);
  }
}

export async function fetchKisiKisiFromFirestore(): Promise<SubjectKisiKisiOverride[]> {
  try {
    const q = query(collection(db, KISI_KISI_COLLECTION), limit(20));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data() as SubjectKisiKisiOverride)
      .filter(
        (item) =>
          typeof item.subjectId === 'string' &&
          typeof item.studyTip === 'string' &&
          Array.isArray(item.kisiKisi) &&
          item.kisiKisi.length > 0
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, KISI_KISI_COLLECTION);
  }
}

export async function saveKisiKisiToFirestore(
  subjectId: SubjectId,
  studyTip: string,
  kisiKisi: string[]
): Promise<void> {
  const cleanTip = studyTip.trim().slice(0, 300);
  const safeTip =
    cleanTip.length >= 5
      ? cleanTip
      : 'Pelajari kembali pokok bahasan utama pada mata pelajaran ini.';

  const cleanIndicators = kisiKisi
    .map((line) => line.trim().slice(0, 300))
    .filter((line) => line.length >= 3)
    .slice(0, 15);

  const safeIndicators =
    cleanIndicators.length > 0
      ? cleanIndicators
      : ['Pemahaman materi pokok semester mata pelajaran ini.'];

  const docPath = `${KISI_KISI_COLLECTION}/${subjectId}`;
  try {
    await setDoc(doc(db, KISI_KISI_COLLECTION, subjectId), {
      subjectId,
      studyTip: safeTip,
      kisiKisi: safeIndicators,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteKisiKisiOverrideFromFirestore(
  subjectId: SubjectId
): Promise<void> {
  const docPath = `${KISI_KISI_COLLECTION}/${subjectId}`;
  try {
    await deleteDoc(doc(db, KISI_KISI_COLLECTION, subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
