import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Trophy,
  History,
  BookOpenCheck,
  ArrowRight,
  ListChecks,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { QUESTIONS, SUBJECTS, SUBJECT_MAP } from './data/questions';
import {
  QuestionGenerationError,
  buildKisiKisiBankQuestions,
  generateQuestionsByKisiKisi,
} from './utils/questionGenerator';
import { evaluateQuestionAnswer } from './utils/questionEvaluator';
import { playStartQuizSound } from './utils/soundEffects';
import {
  Question,
  QuestionAnswer,
  QuizAttempt,
  QuizConfig,
  StudentIdentity,
  SubjectBreakdown,
  SubjectId,
  SubjectInfo,
} from './types';
import { StartModal } from './components/StartModal';
import { QuizArena } from './components/QuizArena';
import { ResultView } from './components/ResultView';
import { LeaderboardSection } from './components/LeaderboardSection';
import { HistorySection } from './components/HistorySection';
import { KisiKisiSection } from './components/KisiKisiSection';
import { TeacherLoginModal } from './components/TeacherLoginModal';
import {
  SubjectKisiKisiOverride,
  deleteAllAttemptsFromFirestore,
  deleteAttemptFromFirestore,
  deleteAttemptsBatchFromFirestore,
  deleteKisiKisiOverrideFromFirestore,
  fetchHistoryFromFirestore,
  fetchKisiKisiFromFirestore,
  fetchLeaderboardFromFirestore,
  saveAttemptToFirestore,
  saveKisiKisiToFirestore,
} from './firebase';

type ActiveView = 'home' | 'kisi_kisi' | 'quiz' | 'result' | 'leaderboard' | 'history';

const LOCAL_IDENTITY_KEY = 'tla_grade5_identity_v1';
const LOCAL_ATTEMPTS_KEY = 'tla_grade5_attempts_v1';
const LOCAL_KISI_KISI_KEY = 'tla_grade5_kisikisi_v1';

function loadSavedIdentity(): StudentIdentity {
  try {
    const raw = localStorage.getItem(LOCAL_IDENTITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        nickname: parsed.nickname || '',
        absen: parsed.absen || '',
        kelas: parsed.kelas === '5B' ? '5B' : '5A',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { nickname: '', absen: '', kelas: '5A' };
}

function loadLocalAttempts(): QuizAttempt[] {
  try {
    const raw = localStorage.getItem(LOCAL_ATTEMPTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveLocalAttempts(list: QuizAttempt[]) {
  try {
    localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function loadLocalKisiKisiOverrides(): Record<string, SubjectKisiKisiOverride> {
  try {
    const raw = localStorage.getItem(LOCAL_KISI_KISI_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed as Record<string, SubjectKisiKisiOverride>;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveLocalKisiKisiOverrides(map: Record<string, SubjectKisiKisiOverride>) {
  try {
    localStorage.setItem(LOCAL_KISI_KISI_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function mergeAttempts(serverList: QuizAttempt[], localList: QuizAttempt[]): QuizAttempt[] {
  const byId = new Map<string, QuizAttempt>();
  for (const item of localList) byId.set(item.id, item);
  for (const item of serverList) byId.set(item.id, item);
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );
}

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [kisiKisiSubject, setKisiKisiSubject] = useState<SubjectId | 'all'>('all');
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [modalPresetConfig, setModalPresetConfig] = useState<QuizConfig>({ mode: 'simulasi_20' });

  const [isTeacher, setIsTeacher] = useState(false);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [kisiKisiOverrides, setKisiKisiOverrides] = useState<
    Record<string, SubjectKisiKisiOverride>
  >(loadLocalKisiKisiOverrides);

  const openStartModal = (preset: QuizConfig = { mode: 'simulasi_20' }) => {
    setModalPresetConfig(preset);
    setStartModalOpen(true);
  };

  const openKisiKisi = (subjectId: SubjectId | 'all' = 'all') => {
    setKisiKisiSubject(subjectId);
    setView('kisi_kisi');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [identity, setIdentity] = useState<StudentIdentity>(loadSavedIdentity);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [activeModeLabel, setActiveModeLabel] = useState('Simulasi TLA Lengkap (20 Soal)');
  const [activeConfig, setActiveConfig] = useState<QuizConfig>({ mode: 'simulasi_20' });
  const [quizSessionKey, setQuizSessionKey] = useState(0);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizGenerationError, setQuizGenerationError] = useState<string | null>(null);
  const [retryCooldownSeconds, setRetryCooldownSeconds] = useState(0);
  const [questionSourceNotice, setQuestionSourceNotice] = useState<string | null>(null);
  const isGeneratingRef = useRef(false);

  useEffect(() => {
    if (retryCooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRetryCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryCooldownSeconds]);

  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [lastAnswers, setLastAnswers] = useState<Record<string, QuestionAnswer>>({});

  const [leaderboard, setLeaderboard] = useState<QuizAttempt[]>([]);
  const [allAttempts, setAllAttempts] = useState<QuizAttempt[]>(loadLocalAttempts);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const effectiveSubjects: SubjectInfo[] = useMemo(() => {
    return SUBJECTS.map((subject) => {
      const override = kisiKisiOverrides[subject.id];
      if (!override) return subject;
      return {
        ...subject,
        studyTip: override.studyTip || subject.studyTip,
        kisiKisi:
          Array.isArray(override.kisiKisi) && override.kisiKisi.length > 0
            ? override.kisiKisi
            : subject.kisiKisi,
      };
    });
  }, [kisiKisiOverrides]);

  const customizedSubjectIds = useMemo(() => {
    return new Set<SubjectId>(Object.keys(kisiKisiOverrides) as SubjectId[]);
  }, [kisiKisiOverrides]);

  const fetchRecords = useCallback(async () => {
    setIsLoadingData(true);
    const localData = loadLocalAttempts();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const sortedLocal = [...localData].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      });
      setAllAttempts(localData);
      setLeaderboard(sortedLocal);
      setIsLoadingData(false);
      return;
    }
    try {
      const [cloudLeaderboard, cloudHistory, cloudKisiKisi] = await Promise.all([
        fetchLeaderboardFromFirestore(),
        fetchHistoryFromFirestore(),
        fetchKisiKisiFromFirestore().catch(() => [] as SubjectKisiKisiOverride[]),
      ]);

      const merged = mergeAttempts(cloudHistory, localData);
      setAllAttempts(merged);

      if (cloudLeaderboard.length > 0) {
        setLeaderboard(cloudLeaderboard);
      } else {
        const sortedLocal = [...merged].sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
          return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
        });
        setLeaderboard(sortedLocal);
      }

      if (cloudKisiKisi.length > 0) {
        const nextOverrides: Record<string, SubjectKisiKisiOverride> = {};
        for (const item of cloudKisiKisi) {
          nextOverrides[item.subjectId] = item;
        }
        setKisiKisiOverrides(nextOverrides);
        saveLocalKisiKisiOverrides(nextOverrides);
      }
    } catch {
      const sortedLocal = [...localData].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      });
      setAllAttempts(localData);
      setLeaderboard(sortedLocal);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const runQuestionGeneration = useCallback(
    async (config: QuizConfig, excludePrompts: string[] = []) => {
      if (isGeneratingRef.current) return;
      isGeneratingRef.current = true;
      setIsGeneratingQuiz(true);
      setQuizGenerationError(null);
      setRetryCooldownSeconds(0);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      try {
        const generated = await generateQuestionsByKisiKisi(
          config,
          effectiveSubjects,
          excludePrompts
        );
        setActiveQuestions(generated);
        setQuizSessionKey((k) => k + 1);
        const mixedHint =
          config.mode === 'per_mapel' && (config.questionFormat || 'mixed') === 'mixed';
        setQuestionSourceNotice(
          mixedHint
            ? 'Paket campuran aktif: 28 Pilihan Ganda, 6 Isian Singkat, dan 6 Drag & Drop sesuai kisi-kisi materi terbaru.'
            : 'Soal disusun otomatis mengacu pada kisi-kisi materi terbaru yang tersimpan.'
        );
      } catch (err) {
        // Automatically fallback to curated question bank matching active kisi-kisi
        const fallbackQuestions = buildKisiKisiBankQuestions(
          config,
          effectiveSubjects,
          excludePrompts
        );
        setActiveQuestions(fallbackQuestions);
        setQuizSessionKey((k) => k + 1);
        setQuizGenerationError(null);
        setRetryCooldownSeconds(0);
        const mixedHint =
          config.mode === 'per_mapel' && (config.questionFormat || 'mixed') === 'mixed';
        setQuestionSourceNotice(
          mixedHint
            ? 'Paket campuran dari bank soal terkurasi: 28 Pilihan Ganda, 6 Isian Singkat, dan 6 Drag & Drop sesuai kisi-kisi aktif.'
            : 'Soal diambil secara otomatis dari bank soal terkurasi sesuai kisi-kisi materi aktif.'
        );
      } finally {
        isGeneratingRef.current = false;
        setIsGeneratingQuiz(false);
      }
    },
    [effectiveSubjects]
  );

  const handleUseBankFallback = () => {
    const excludePrompts = activeQuestions.map((q) => q.prompt);
    const bankQuestions = buildKisiKisiBankQuestions(
      activeConfig,
      effectiveSubjects,
      excludePrompts
    );
    setActiveQuestions(bankQuestions);
    setQuizSessionKey((k) => k + 1);
    setQuizGenerationError(null);
    setRetryCooldownSeconds(0);
    setQuestionSourceNotice(
      'Soal diambil dari bank soal bawaan yang diprioritaskan sesuai kisi-kisi materi aktif.'
    );
  };

  const handleStartQuiz = (studentIdentity: StudentIdentity, config: QuizConfig) => {
    setIdentity(studentIdentity);
    try {
      localStorage.setItem(LOCAL_IDENTITY_KEY, JSON.stringify(studentIdentity));
    } catch {
      // ignore
    }

    const label =
      config.mode === 'simulasi_20'
        ? 'Simulasi Lengkap (20 Soal)'
        : config.mode === 'simulasi_30'
        ? 'Simulasi Penuh (30 Soal)'
        : `Fokus ${SUBJECT_MAP[config.subjectId || 'pancasila'].shortName}`;

    setActiveConfig(config);
    setActiveModeLabel(label);
    setActiveQuestions([]);
    setStartModalOpen(false);
    void runQuestionGeneration(config);
  };

  const handleRegenerateQuestions = () => {
    const excludePrompts = activeQuestions.map((q) => q.prompt);
    void runQuestionGeneration(activeConfig, excludePrompts);
  };

  const handleFinishQuiz = async (
    answers: Record<string, QuestionAnswer>,
    durationSeconds: number
  ) => {
    let correctCount = 0;
    const perSubjectCounts = new Map<string, { correct: number; total: number }>();

    for (const q of activeQuestions) {
      const entry = perSubjectCounts.get(q.subjectId) || { correct: 0, total: 0 };
      entry.total += 1;
      if (evaluateQuestionAnswer(q, answers[q.id])) {
        correctCount += 1;
        entry.correct += 1;
      }
      perSubjectCounts.set(q.subjectId, entry);
    }

    const subjectBreakdown: SubjectBreakdown[] = Array.from(perSubjectCounts.entries()).map(
      ([subId, stats]) => {
        const subjectInfo = SUBJECT_MAP[subId as keyof typeof SUBJECT_MAP];
        return {
          subjectId: subjectInfo.id,
          subjectName: subjectInfo.name,
          correct: stats.correct,
          total: stats.total,
          percentage: Math.round((stats.correct / stats.total) * 100),
        };
      }
    );

    const score = Math.round((correctCount / activeQuestions.length) * 100);

    const newAttempt: QuizAttempt = {
      id: `tla-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nickname: identity.nickname,
      absen: identity.absen,
      kelas: identity.kelas,
      mode: activeConfig.mode,
      modeLabel: activeModeLabel,
      score,
      correctCount,
      totalQuestions: activeQuestions.length,
      durationSeconds,
      completedAt: new Date().toISOString(),
      subjectBreakdown,
    };

    const updatedLocal = [newAttempt, ...loadLocalAttempts()].slice(0, 100);
    saveLocalAttempts(updatedLocal);

    setLastAttempt(newAttempt);
    setLastAnswers(answers);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      await saveAttemptToFirestore(newAttempt);
    } catch {
      // local fallback already saved
    }
    await fetchRecords();
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    if (!isTeacher) return;

    const updatedLocal = loadLocalAttempts().filter((item) => item.id !== attemptId);
    saveLocalAttempts(updatedLocal);
    setLeaderboard((prev) => prev.filter((item) => item.id !== attemptId));
    setAllAttempts((prev) => prev.filter((item) => item.id !== attemptId));

    try {
      await deleteAttemptFromFirestore(attemptId);
    } catch {
      // ignore if local-only item
    }
    await fetchRecords();
  };

  const handleDeleteStudentAttempts = async (student: {
    nickname: string;
    absen: string;
    kelas: string;
  }) => {
    if (!isTeacher) return;

    const targetName = student.nickname.trim().toLowerCase();
    const targetAbsen = student.absen.trim();
    const targetKelas = student.kelas.trim().toUpperCase();

    const isTarget = (item: QuizAttempt) =>
      item.nickname.trim().toLowerCase() === targetName &&
      item.absen.trim() === targetAbsen &&
      item.kelas.trim().toUpperCase() === targetKelas;

    const idsToDelete = new Set<string>();
    for (const item of leaderboard) {
      if (isTarget(item)) idsToDelete.add(item.id);
    }
    for (const item of allAttempts) {
      if (isTarget(item)) idsToDelete.add(item.id);
    }

    const updatedLocal = loadLocalAttempts().filter((item) => !isTarget(item));
    saveLocalAttempts(updatedLocal);
    setLeaderboard((prev) => prev.filter((item) => !isTarget(item)));
    setAllAttempts((prev) => prev.filter((item) => !isTarget(item)));

    try {
      await deleteAttemptsBatchFromFirestore(Array.from(idsToDelete));
    } catch {
      // fallback already cleared locally
    }
    await fetchRecords();
  };

  const handleDeleteAllAttempts = async () => {
    if (!isTeacher) return;

    saveLocalAttempts([]);
    setLeaderboard([]);
    setAllAttempts([]);

    try {
      await deleteAllAttemptsFromFirestore();
    } catch {
      // fallback already cleared locally
    }
    await fetchRecords();
  };

  const handleSaveSubjectKisiKisi = async (
    subjectId: SubjectId,
    studyTip: string,
    kisiKisi: string[]
  ) => {
    if (!isTeacher) return;

    const nextEntry: SubjectKisiKisiOverride = {
      subjectId,
      studyTip,
      kisiKisi,
    };
    const nextOverrides = {
      ...kisiKisiOverrides,
      [subjectId]: nextEntry,
    };
    setKisiKisiOverrides(nextOverrides);
    saveLocalKisiKisiOverrides(nextOverrides);

    try {
      await saveKisiKisiToFirestore(subjectId, studyTip, kisiKisi);
    } catch {
      // local override already updated
    }
  };

  const handleResetSubjectKisiKisi = async (subjectId: SubjectId) => {
    if (!isTeacher) return;

    const nextOverrides = { ...kisiKisiOverrides };
    delete nextOverrides[subjectId];
    setKisiKisiOverrides(nextOverrides);
    saveLocalKisiKisiOverrides(nextOverrides);

    try {
      await deleteKisiKisiOverrideFromFirestore(subjectId);
    } catch {
      // local override already removed
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('home')}
            className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            The Learning Arena
          </button>

          {/* Zone 2: 5 clean single-line text nav links */}
          {view !== 'quiz' && (
            <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
              <button
                type="button"
                onClick={() => setView('home')}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === 'home'
                    ? 'text-slate-900 underline decoration-[#0284C7] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => openKisiKisi('all')}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === 'kisi_kisi'
                    ? 'text-slate-900 underline decoration-[#0284C7] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Kisi-kisi
              </button>
              <button
                type="button"
                onClick={() => setView('leaderboard')}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === 'leaderboard'
                    ? 'text-slate-900 underline decoration-[#0284C7] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Papan Peringkat
              </button>
              <button
                type="button"
                onClick={() => setView('history')}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === 'history'
                    ? 'text-slate-900 underline decoration-[#0284C7] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Histori Nilai
              </button>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(true)}
                className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isTeacher
                    ? 'font-semibold text-emerald-700 hover:text-emerald-800'
                    : 'hover:text-slate-900'
                }`}
              >
                {isTeacher && <ShieldCheck className="h-4 w-4 shrink-0" />}
                <span>{isTeacher ? 'Mode Guru' : 'Login Guru'}</span>
              </button>
            </nav>
          )}

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            {view === 'quiz' ? (
              <span className="font-mono-num text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
                Ujian Berlangsung
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playStartQuizSound();
                  openStartModal();
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0 sm:text-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Mulai Kuis
              </button>
            )}
          </div>
        </div>

        {/* Mobile sub-nav links when not in quiz */}
        {view !== 'quiz' && (
          <div className="flex flex-wrap items-center justify-center gap-4 border-t border-slate-100 px-4 py-2 text-xs font-medium text-slate-600 md:hidden">
            <button
              type="button"
              onClick={() => setView('home')}
              className={`whitespace-nowrap shrink-0 ${
                view === 'home' ? 'font-semibold text-[#0284C7]' : ''
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => openKisiKisi('all')}
              className={`whitespace-nowrap shrink-0 ${
                view === 'kisi_kisi' ? 'font-semibold text-[#0284C7]' : ''
              }`}
            >
              Kisi-kisi
            </button>
            <button
              type="button"
              onClick={() => setView('leaderboard')}
              className={`whitespace-nowrap shrink-0 ${
                view === 'leaderboard' ? 'font-semibold text-[#0284C7]' : ''
              }`}
            >
              Papan Peringkat
            </button>
            <button
              type="button"
              onClick={() => setView('history')}
              className={`whitespace-nowrap shrink-0 ${
                view === 'history' ? 'font-semibold text-[#0284C7]' : ''
              }`}
            >
              Histori Nilai
            </button>
            <button
              type="button"
              onClick={() => setTeacherModalOpen(true)}
              className={`whitespace-nowrap shrink-0 ${
                isTeacher ? 'font-semibold text-emerald-700' : ''
              }`}
            >
              {isTeacher ? 'Mode Guru' : 'Login Guru'}
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>
        {view === 'home' && (
          <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
            {/* Hero Section */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold text-[#0284C7]">
                  TLA · Simulasi Sumatif Akhir Semester Kelas 5
                </p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                  Uji Pemahaman Materi Semester Kelas 5 Secara Menyeluruh
                </h1>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  Latihan soal pilihan ganda interaktif mencakup 10 mata pelajaran utama. Dapatkan
                  skor akhir, umpan balik otomatis, pembahasan soal, papan peringkat siswa, dan
                  pantau histori perkembangan nilaimu.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playStartQuizSound();
                      openStartModal();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Mulai Simulasi TLA
                  </button>

                  <button
                    type="button"
                    onClick={() => openKisiKisi('all')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <ListChecks className="h-4 w-4 text-[#0284C7]" />
                    Kisi-Kisi Mapel
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('leaderboard')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Trophy className="h-4 w-4 text-amber-600" />
                    Papan Peringkat
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('history')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <History className="h-4 w-4 text-slate-500" />
                    Histori Nilai
                  </button>
                </div>
              </div>

              {/* 4-Column Quick Metrics */}
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-slate-500">Cakupan Materi</div>
                  <div className="font-mono-num mt-1 text-xl font-bold text-slate-900">
                    {effectiveSubjects.length} Mapel
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Bank Soal SAS</div>
                  <div className="font-mono-num mt-1 text-xl font-bold text-slate-900">
                    {QUESTIONS.length} Soal PG
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Penilaian</div>
                  <div className="mt-1 text-xl font-bold text-slate-900">Skor & Umpan Balik</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Percobaan</div>
                  <div className="font-mono-num mt-1 text-xl font-bold text-slate-900">
                    {allAttempts.length}x
                  </div>
                </div>
              </div>
            </section>

            {/* 10 Subjects Overview */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    Materi 10 Mata Pelajaran Kelas 5
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Pelajari kisi-kisi materi tiap mata pelajaran atau langsung mulai latihan 40 soal.
                  </p>
                </div>
                <div className="flex items-center gap-5">
                  <button
                    type="button"
                    onClick={() => openKisiKisi('all')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    <span>Lihat Semua Kisi-kisi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openStartModal()}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    <span>Pilih Paket Soal</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {effectiveSubjects.map((subject, idx) => {
                  const bankCount = QUESTIONS.filter((q) => q.subjectId === subject.id).length;
                  return (
                  <article
                    key={subject.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
                  >
                    <button
                      type="button"
                      onClick={() => openStartModal({ mode: 'per_mapel', subjectId: subject.id })}
                      className="text-left focus-visible:outline-2 focus-visible:outline-[#0284C7]"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="font-mono-num font-semibold">
                          {String(idx + 1).padStart(2, '0')} · {bankCount} Soal
                        </span>
                        <BookOpenCheck className="h-4 w-4 text-slate-400" />
                      </div>
                      <div className="mt-3">
                        <div className="text-sm font-bold text-slate-900">{subject.name}</div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {subject.studyTip}
                        </p>
                      </div>
                    </button>

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => openKisiKisi(subject.id)}
                        className="font-medium text-slate-600 transition-colors hover:text-[#0284C7] whitespace-nowrap shrink-0"
                      >
                        {isTeacher ? 'Edit Kisi-kisi' : 'Kisi-kisi'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openStartModal({ mode: 'per_mapel', subjectId: subject.id })}
                        className="inline-flex items-center gap-1 font-semibold text-[#0284C7] transition-colors hover:text-[#0369A1] whitespace-nowrap shrink-0"
                      >
                        <span>Latihan</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                  );
                })}
              </div>
            </section>

            {/* Leaderboard Section on Home */}
            <LeaderboardSection
              entries={leaderboard}
              isLoading={isLoadingData}
              isTeacher={isTeacher}
              onStartQuiz={() => openStartModal()}
              onStartSimulationMode={(mode) => openStartModal({ mode })}
              onStartSubjectQuiz={(subjectId) =>
                openStartModal({ mode: 'per_mapel', subjectId })
              }
              onDeleteAttempt={handleDeleteAttempt}
              onDeleteStudentAttempts={handleDeleteStudentAttempts}
              onDeleteAllAttempts={handleDeleteAllAttempts}
            />
          </div>
        )}

        {view === 'quiz' && (
          <>
            {isGeneratingQuiz ? (
              <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
                <div className="rounded-xl border border-slate-200 bg-white p-8">
                  <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[#0284C7]" />
                  <h2 className="mt-4 text-xl font-bold text-slate-900">
                    Menyusun Soal Sesuai Kisi-Kisi
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Sedang membuat paket soal <strong>{activeModeLabel}</strong> yang mengacu langsung pada indikator kisi-kisi materi terbaru. Mohon tunggu sebentar...
                  </p>
                </div>
              </div>
            ) : quizGenerationError ? (
              <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
                <div className="rounded-xl border border-red-200 bg-white p-6 sm:p-8">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">
                        Tidak Dapat Generate Soal Otomatis
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">{quizGenerationError}</p>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={retryCooldownSeconds > 0}
                      onClick={handleRegenerateQuestions}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="h-4 w-4" />
                      {retryCooldownSeconds > 0
                        ? `Coba Generate Ulang (${retryCooldownSeconds}d)`
                        : 'Coba Generate Ulang'}
                    </button>

                    <button
                      type="button"
                      onClick={handleUseBankFallback}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Gunakan Bank Soal Bawaan (Sesuai Kisi-kisi)
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('home')}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-900"
                    >
                      Kembali ke Beranda
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              activeQuestions.length > 0 && (
                <QuizArena
                  key={quizSessionKey}
                  identity={identity}
                  questions={activeQuestions}
                  modeLabel={activeModeLabel}
                  isTeacher={isTeacher}
                  questionSourceNotice={questionSourceNotice}
                  onRegenerateQuestions={handleRegenerateQuestions}
                  onFinish={handleFinishQuiz}
                  onCancel={() => setView('home')}
                />
              )
            )}
          </>
        )}

        {view === 'result' && lastAttempt && (
          <ResultView
            attempt={lastAttempt}
            questions={activeQuestions}
            answers={lastAnswers}
            onRetry={() => openStartModal(activeConfig)}
            onRegenerate={handleRegenerateQuestions}
            onGoLeaderboard={() => setView('leaderboard')}
            onGoHistory={() => setView('history')}
          />
        )}

        {view === 'leaderboard' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <LeaderboardSection
              entries={leaderboard}
              isLoading={isLoadingData}
              isTeacher={isTeacher}
              onStartQuiz={() => openStartModal()}
              onStartSimulationMode={(mode) => openStartModal({ mode })}
              onStartSubjectQuiz={(subjectId) =>
                openStartModal({ mode: 'per_mapel', subjectId })
              }
              onDeleteAttempt={handleDeleteAttempt}
              onDeleteStudentAttempts={handleDeleteStudentAttempts}
              onDeleteAllAttempts={handleDeleteAllAttempts}
            />
          </div>
        )}

        {view === 'kisi_kisi' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <KisiKisiSection
              subjects={effectiveSubjects}
              customizedSubjectIds={customizedSubjectIds}
              initialSubjectId={kisiKisiSubject}
              isTeacher={isTeacher}
              onStartSubject={(subjectId) => openStartModal({ mode: 'per_mapel', subjectId })}
              onStartFullSimulation={() => {
                playStartQuizSound();
                openStartModal({ mode: 'simulasi_20' });
              }}
              onSaveSubjectKisiKisi={handleSaveSubjectKisiKisi}
              onResetSubjectKisiKisi={handleResetSubjectKisiKisi}
            />
          </div>
        )}

        {view === 'history' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <HistorySection
              attempts={allAttempts}
              currentIdentity={identity}
              isLoading={isLoadingData}
              isTeacher={isTeacher}
              onStartQuiz={() => openStartModal()}
              onDeleteAttempt={handleDeleteAttempt}
              onDeleteAllAttempts={handleDeleteAllAttempts}
            />
          </div>
        )}
      </main>

      {/* Start Gate Window ("Jendela MULAI") */}
      <StartModal
        isOpen={startModalOpen}
        subjects={effectiveSubjects}
        initialIdentity={identity}
        initialConfig={modalPresetConfig}
        onClose={() => setStartModalOpen(false)}
        onStart={handleStartQuiz}
      />

      {/* Teacher Login & Full Access Dialog */}
      <TeacherLoginModal
        isOpen={teacherModalOpen}
        isTeacher={isTeacher}
        onClose={() => setTeacherModalOpen(false)}
        onLoginSuccess={() => setIsTeacher(true)}
        onLogout={() => setIsTeacher(false)}
        onNavigate={(target) => {
          setView(target);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-slate-500 sm:px-6">
          <span>The Learning Arena (TLA) · Simulasi Sumatif Akhir Semester Kelas 5</span>
          <span>10 Mata Pelajaran · Pilihan Ganda Interaktif</span>
        </div>
      </footer>
    </div>
  );
}
