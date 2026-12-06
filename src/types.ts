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

export type MathVisualType =
  | 'persegi'
  | 'persegi_panjang'
  | 'segitiga'
  | 'jajar_genjang'
  | 'trapesium'
  | 'layang_layang'
  | 'belah_ketupat'
  | 'kubus'
  | 'balok'
  | 'jaring_kubus'
  | 'pecahan'
  | 'jam'
  | 'diagram_batang'
  | 'rute_jarak'
  | 'debit_tabung';

export interface MathVisualBarItem {
  label: string;
  value: number;
}

export interface MathVisual {
  type: MathVisualType;
  caption?: string;
  sisi?: string;
  panjang?: string;
  lebar?: string;
  alas?: string;
  alasAtas?: string;
  alasBawah?: string;
  sisiMiringKiri?: string;
  sisiMiringKanan?: string;
  tinggi?: string;
  diagonal1?: string;
  diagonal2?: string;
  sudutA?: string;
  sudutB?: string;
  sudutC?: string;
  rightAngle?: boolean;
  numerator?: number;
  denominator?: number;
  fractionStyle?: 'lingkaran' | 'batang';
  hour?: number;
  minute?: number;
  endHour?: number;
  endMinute?: number;
  bars?: MathVisualBarItem[];
  unit?: string;
  originLabel?: string;
  destLabel?: string;
  distanceLabel?: string;
  subLabel?: string;
  volumeLabel?: string;
  timeLabel?: string;
}

export type QuestionType = 'single_choice' | 'fill_blank' | 'drag_drop';

export interface DragDropPair {
  id: string;
  prompt: string;
  match: string;
}

export type QuestionAnswer = number | string | Record<string, string>;

export interface Question {
  id: string;
  subjectId: SubjectId;
  type?: QuestionType;
  topic: string;
  prompt: string;
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  acceptedAnswers?: string[];
  answerPlaceholder?: string;
  hintText?: string;
  pairs?: DragDropPair[];
  shuffledMatches?: string[];
  explanation: string;
  mathVisual?: MathVisual;
}

export interface StudentIdentity {
  nickname: string;
  absen: string;
  kelas: string;
}

export type QuizMode = 'simulasi_20' | 'simulasi_30' | 'per_mapel';
export type QuestionFormatPreference = 'mixed' | 'single_choice_only';

export interface QuizConfig {
  mode: QuizMode;
  subjectId?: SubjectId;
  questionFormat?: QuestionFormatPreference;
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
  answers?: Record<string, QuestionAnswer>;
}
