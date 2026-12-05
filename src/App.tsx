import React, { useCallback, useEffect, useState } from 'react';
import { Play, Trophy, History, BookOpenCheck, ArrowRight } from 'lucide-react';
import { SUBJECTS, SUBJECT_MAP, buildQuizQuestions } from './data/questions';
import {
  Question,
  QuizAttempt,
  QuizConfig,
  StudentIdentity,
  SubjectBreakdown,
} from './types';
import { StartModal } from './components/StartModal';
import { QuizArena } from './components/QuizArena';
import { ResultView } from './components/ResultView';
import { LeaderboardSection } from './components/LeaderboardSection';
import { HistorySection } from './components/HistorySection';

type ActiveView = 'home' | 'quiz' | 'result' | 'leaderboard' | 'history';

const LOCAL_IDENTITY_KEY = 'tla_grade5_identity_v1';
const LOCAL_ATTEMPTS_KEY = 'tla_grade5_attempts_v1';

function loadSavedIdentity(): StudentIdentity {
  try {
    const raw = localStorage.getItem(LOCAL_IDENTITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        nickname: parsed.nickname || '',
        absen: parsed.absen || '',
        kelas: parsed.kelas || '5A',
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
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [modalPresetConfig, setModalPresetConfig] = useState<QuizConfig>({ mode: 'simulasi_20' });

  const openStartModal = (preset: QuizConfig = { mode: 'simulasi_20' }) => {
    setModalPresetConfig(preset);
    setStartModalOpen(true);
  };

  const [identity, setIdentity] = useState<StudentIdentity>(loadSavedIdentity);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [activeModeLabel, setActiveModeLabel] = useState('Simulasi TLA Lengkap (20 Soal)');
  const [activeConfig, setActiveConfig] = useState<QuizConfig>({ mode: 'simulasi_20' });

  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [lastAnswers, setLastAnswers] = useState<Record<string, number>>({});

  const [leaderboard, setLeaderboard] = useState<QuizAttempt[]>([]);
  const [allAttempts, setAllAttempts] = useState<QuizAttempt[]>(loadLocalAttempts);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const fetchRecords = useCallback(async () => {
    setIsLoadingData(true);
    const localData = loadLocalAttempts();
    try {
      const [lbRes, histRes] = await Promise.all([
        fetch('/api/leaderboard'),
        fetch('/api/attempts'),
      ]);

      let serverLeaderboard: QuizAttempt[] = [];
      let serverHistory: QuizAttempt[] = [];

      if (lbRes.ok) {
        const lbJson = await lbRes.json();
        if (Array.isArray(lbJson.leaderboard)) {
          serverLeaderboard = lbJson.leaderboard;
        }
      }
      if (histRes.ok) {
        const histJson = await histRes.json();
        if (Array.isArray(histJson.attempts)) {
          serverHistory = histJson.attempts;
        }
      }

      const merged = mergeAttempts(serverHistory, localData);
      setAllAttempts(merged);

      if (serverLeaderboard.length > 0) {
        setLeaderboard(serverLeaderboard);
      } else {
        const sortedLocal = [...merged].sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score;
          return a.durationSeconds - b.durationSeconds;
        });
        setLeaderboard(sortedLocal.slice(0, 10));
      }
    } catch {
      const sortedLocal = [...localData].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.durationSeconds - b.durationSeconds;
      });
      setAllAttempts(localData);
      setLeaderboard(sortedLocal.slice(0, 10));
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleStartQuiz = (studentIdentity: StudentIdentity, config: QuizConfig) => {
    setIdentity(studentIdentity);
    try {
      localStorage.setItem(LOCAL_IDENTITY_KEY, JSON.stringify(studentIdentity));
    } catch {
      // ignore
    }

    const questions = buildQuizQuestions(config.mode, config.subjectId);
    const label =
      config.mode === 'simulasi_20'
        ? 'Simulasi Lengkap (20 Soal)'
        : config.mode === 'simulasi_30'
        ? 'Simulasi Penuh (30 Soal)'
        : `Fokus ${SUBJECT_MAP[config.subjectId || 'pancasila'].shortName}`;

    setActiveConfig(config);
    setActiveQuestions(questions);
    setActiveModeLabel(label);
    setStartModalOpen(false);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishQuiz = async (answers: Record<string, number>, durationSeconds: number) => {
    let correctCount = 0;
    const perSubjectCounts = new Map<string, { correct: number; total: number }>();

    for (const q of activeQuestions) {
      const entry = perSubjectCounts.get(q.subjectId) || { correct: 0, total: 0 };
      entry.total += 1;
      if (answers[q.id] === q.correctIndex) {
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

    // Save locally immediately
    const updatedLocal = [newAttempt, ...loadLocalAttempts()].slice(0, 100);
    try {
      localStorage.setItem(LOCAL_ATTEMPTS_KEY, JSON.stringify(updatedLocal));
    } catch {
      // ignore
    }

    setLastAttempt(newAttempt);
    setLastAnswers(answers);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Persist to server and refresh leaderboard + history
    try {
      await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAttempt),
      });
    } catch {
      // local fallback already saved
    }
    await fetchRecords();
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

          {/* Zone 2: Clean single-line text nav links */}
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
                onClick={() => setView('leaderboard')}
                className={`transition-colors whitespace-nowrap shrink-0 ${
                  view === 'leaderboard'
                    ? 'text-slate-900 underline decoration-[#0284C7] decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Peringkat 10 Besar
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
                onClick={() => openStartModal()}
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
          <div className="flex items-center justify-center gap-6 border-t border-slate-100 px-4 py-2 text-xs font-medium text-slate-600 md:hidden">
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
              onClick={() => setView('leaderboard')}
              className={`whitespace-nowrap shrink-0 ${
                view === 'leaderboard' ? 'font-semibold text-[#0284C7]' : ''
              }`}
            >
              Peringkat 10 Besar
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
                  skor akhir, umpan balik otomatis, pembahasan soal, peringkat sepuluh besar, dan
                  pantau histori perkembangan nilaimu.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openStartModal()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Mulai Simulasi TLA
                  </button>

                  <button
                    type="button"
                    onClick={() => setView('leaderboard')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Trophy className="h-4 w-4 text-amber-600" />
                    Peringkat 10 Besar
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
                    10 Mapel
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Bank Soal SAS</div>
                  <div className="font-mono-num mt-1 text-xl font-bold text-slate-900">
                    400 Soal PG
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
                    Semua mata pelajaran berikut diujikan dalam paket Simulasi TLA Lengkap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openStartModal()}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap shrink-0"
                >
                  <span>Pilih Paket Soal</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {SUBJECTS.map((subject, idx) => (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => openStartModal({ mode: 'per_mapel', subjectId: subject.id })}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#0284C7] hover:bg-slate-50/60"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono-num font-semibold">
                        {String(idx + 1).padStart(2, '0')}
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
                ))}
              </div>
            </section>

            {/* Top 10 Leaderboard Preview on Home */}
            <LeaderboardSection
              entries={leaderboard}
              isLoading={isLoadingData}
              onStartQuiz={() => openStartModal()}
            />
          </div>
        )}

        {view === 'quiz' && activeQuestions.length > 0 && (
          <QuizArena
            identity={identity}
            questions={activeQuestions}
            modeLabel={activeModeLabel}
            onFinish={handleFinishQuiz}
            onCancel={() => setView('home')}
          />
        )}

        {view === 'result' && lastAttempt && (
          <ResultView
            attempt={lastAttempt}
            questions={activeQuestions}
            answers={lastAnswers}
            onRetry={() => openStartModal(activeConfig)}
            onGoLeaderboard={() => setView('leaderboard')}
            onGoHistory={() => setView('history')}
          />
        )}

        {view === 'leaderboard' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <LeaderboardSection
              entries={leaderboard}
              isLoading={isLoadingData}
              onStartQuiz={() => openStartModal()}
            />
          </div>
        )}

        {view === 'history' && (
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <HistorySection
              attempts={allAttempts}
              currentIdentity={identity}
              isLoading={isLoadingData}
              onStartQuiz={() => openStartModal()}
            />
          </div>
        )}
      </main>

      {/* Start Gate Window ("Jendela MULAI") */}
      <StartModal
        isOpen={startModalOpen}
        initialIdentity={identity}
        initialConfig={modalPresetConfig}
        onClose={() => setStartModalOpen(false)}
        onStart={handleStartQuiz}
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
