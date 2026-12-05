import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { QuizAttempt } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const ATTEMPTS_COLLECTION = 'attempts';

export async function fetchLeaderboardFromFirestore(): Promise<QuizAttempt[]> {
  try {
    const q = query(
      collection(db, ATTEMPTS_COLLECTION),
      orderBy('score', 'desc'),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((d) => d.data() as QuizAttempt);
    return items
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      })
      .slice(0, 10);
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
