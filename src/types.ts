export type SubjectId =
  | 'pancasila'
  | 'matematika'
  | 'ipas'
  | 'bahasa_indonesia'
  | 'bahasa_jawa'
  | 'bahasa_inggris'
  | 'seni_musik'
  | 'seni_rupa'
  | 'pendidikan_agama'
  | 'pjok';

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  shortName: string;
  studyTip: string;
  kisiKisi: string[];
}

export interface Question {
  id: string;
  subjectId: SubjectId;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface StudentIdentity {
  nickname: string;
  absen: string;
  kelas: string;
}

export type QuizMode = 'simulasi_20' | 'simulasi_30' | 'per_mapel';

export interface QuizConfig {
  mode: QuizMode;
  subjectId?: SubjectId;
}

export interface SubjectBreakdown {
  subjectId: SubjectId;
  subjectName: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface QuestionResult {
  questionId: string;
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  nickname: string;
  absen: string;
  kelas: string;
  mode: QuizMode;
  modeLabel: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
  subjectBreakdown: SubjectBreakdown[];
  answers?: Record<string, number>;
}
