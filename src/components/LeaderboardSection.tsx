import React, { useMemo, useState } from 'react';
import {
  Trophy,
  Medal,
  Clock,
  Play,
  ArrowRight,
  Layers,
  Users,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_MAP } from '../data/questions';
import { QuizAttempt, SubjectId } from '../types';
import { formatDateTime, formatDuration } from '../utils/feedback';

interface LeaderboardSectionProps {
  entries: QuizAttempt[];
  isLoading: boolean;
  isTeacher?: boolean;
  onStartQuiz: () => void;
  onStartSimulationMode?: (mode: 'simulasi_20' | 'simulasi_30') => void;
  onStartSubjectQuiz?: (subjectId: SubjectId) => void;
  onDeleteAttempt?: (attemptId: string) => Promise<void>;
  onDeleteStudentAttempts?: (student: {
    nickname: string;
    absen: string;
    kelas: string;
  }) => Promise<void>;
  onDeleteAllAttempts?: () => Promise<void>;
}

type LeaderboardTab = 'simulasi_20' | 'simulasi_30' | 'grouped' | SubjectId;

interface SubjectRankedStudent {
  studentKey: string;
  nickname: string;
  absen: string;
  kelas: string;
  percentage: number;
  correct: number;
  total: number;
  durationSeconds: number;
  completedAt: string;
  modeLabel: string;
  attemptCount: number;
}

function getClassStyling(kelas: string) {
  const normalized = kelas.trim().toUpperCase();
  const isClass5A = normalized === '5A';
  const isClass5B = normalized === '5B';

  return {
    topLineColor: isClass5A
      ? 'bg-emerald-500'
      : isClass5B
      ? 'bg-red-500'
      : 'bg-slate-300',
    classTextColor: isClass5A
      ? 'font-medium text-emerald-700'
      : isClass5B
      ? 'font-medium text-red-700'
      : 'text-slate-500',
  };
}

function getRankBadgeStyle(rank: number) {
  if (rank === 1) return 'bg-amber-50 text-amber-700 border-amber-200';
  if (rank === 2) return 'bg-slate-100 text-slate-700 border-slate-300';
  if (rank === 3) return 'bg-orange-50 text-orange-700 border-orange-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
}

function buildSubjectRankings(
  entries: QuizAttempt[],
  subjectId: SubjectId,
  kelasFilter: string
): SubjectRankedStudent[] {
  const byStudent = new Map<
    string,
    { best: SubjectRankedStudent; attemptCount: number }
  >();

  for (const entry of entries) {
    if (entry.mode !== 'per_mapel') continue;
    if (
      kelasFilter !== 'semua' &&
      entry.kelas.trim().toUpperCase() !== kelasFilter.toUpperCase()
    ) {
      continue;
    }

    const breakdown = entry.subjectBreakdown?.find((b) => b.subjectId === subjectId);
    if (!breakdown || breakdown.total <= 0) continue;

    const normalizedKelas = entry.kelas.trim().toUpperCase();
    const normalizedAbsen = entry.absen.trim();
    const normalizedName = entry.nickname.trim().toLowerCase();
    const studentKey = `${normalizedKelas}::${normalizedAbsen}::${normalizedName}`;

    const candidate: SubjectRankedStudent = {
      studentKey,
      nickname: entry.nickname.trim(),
      absen: entry.absen.trim(),
      kelas: normalizedKelas || entry.kelas,
      percentage: breakdown.percentage,
      correct: breakdown.correct,
      total: breakdown.total,
      durationSeconds: entry.durationSeconds,
      completedAt: entry.completedAt,
      modeLabel: entry.modeLabel,
      attemptCount: 1,
    };

    const existing = byStudent.get(studentKey);
    if (!existing) {
      byStudent.set(studentKey, { best: candidate, attemptCount: 1 });
    } else {
      existing.attemptCount += 1;
      const prev = existing.best;
      const isBetter =
        candidate.percentage > prev.percentage ||
        (candidate.percentage === prev.percentage && candidate.total > prev.total) ||
        (candidate.percentage === prev.percentage &&
          candidate.total === prev.total &&
          candidate.durationSeconds < prev.durationSeconds) ||
        (candidate.percentage === prev.percentage &&
          candidate.total === prev.total &&
          candidate.durationSeconds === prev.durationSeconds &&
          new Date(candidate.completedAt).getTime() > new Date(prev.completedAt).getTime());

      if (isBetter) {
        existing.best = candidate;
      }
    }
  }

  return Array.from(byStudent.values())
    .map((item) => ({
      ...item.best,
      attemptCount: item.attemptCount,
    }))
    .sort((a, b) => {
      if (b.percentage !== a.percentage) return b.percentage - a.percentage;
      if (b.total !== a.total) return b.total - a.total;
      if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
      return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
    });
}

export const LeaderboardSection: React.FC<LeaderboardSectionProps> = ({
  entries,
  isLoading,
  isTeacher = false,
  onStartQuiz,
  onStartSimulationMode,
  onStartSubjectQuiz,
  onDeleteAttempt,
  onDeleteStudentAttempts,
  onDeleteAllAttempts,
}) => {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('grouped');
  const [kelasFilter, setKelasFilter] = useState<string>('semua');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [confirmTargetKey, setConfirmTargetKey] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const perMapelEntriesCount = useMemo(() => {
    return entries.filter((entry) => {
      if (entry.mode !== 'per_mapel') return false;
      if (kelasFilter !== 'semua') {
        return entry.kelas.trim().toUpperCase() === kelasFilter.toUpperCase();
      }
      return true;
    }).length;
  }, [entries, kelasFilter]);

  const simulasi20Entries = useMemo(() => {
    return entries
      .filter((entry) => {
        if (entry.mode !== 'simulasi_20') return false;
        if (kelasFilter !== 'semua') {
          return entry.kelas.trim().toUpperCase() === kelasFilter.toUpperCase();
        }
        return true;
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      });
  }, [entries, kelasFilter]);

  const simulasi30Entries = useMemo(() => {
    return entries
      .filter((entry) => {
        if (entry.mode !== 'simulasi_30') return false;
        if (kelasFilter !== 'semua') {
          return entry.kelas.trim().toUpperCase() === kelasFilter.toUpperCase();
        }
        return true;
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      });
  }, [entries, kelasFilter]);

  const groupedBySubject = useMemo(() => {
    return SUBJECTS.map((subject) => ({
      subject,
      rankings: buildSubjectRankings(entries, subject.id, kelasFilter),
    }));
  }, [entries, kelasFilter]);

  const selectedSubjectRankings = useMemo(() => {
    if (
      activeTab === 'simulasi_20' ||
      activeTab === 'simulasi_30' ||
      activeTab === 'grouped'
    ) {
      return [];
    }
    return buildSubjectRankings(entries, activeTab, kelasFilter);
  }, [activeTab, entries, kelasFilter]);

  const selectedSubjectInfo =
    activeTab !== 'simulasi_20' &&
    activeTab !== 'simulasi_30' &&
    activeTab !== 'grouped'
      ? SUBJECT_MAP[activeTab]
      : null;

  const subjectSummary = useMemo(() => {
    if (selectedSubjectRankings.length === 0) {
      return { count: 0, average: 0, topStudent: null as SubjectRankedStudent | null };
    }
    const sum = selectedSubjectRankings.reduce((acc, s) => acc + s.percentage, 0);
    return {
      count: selectedSubjectRankings.length,
      average: Math.round(sum / selectedSubjectRankings.length),
      topStudent: selectedSubjectRankings[0],
    };
  }, [selectedSubjectRankings]);

  const handlePracticeSubject = (subjectId: SubjectId) => {
    if (onStartSubjectQuiz) {
      onStartSubjectQuiz(subjectId);
    } else {
      onStartQuiz();
    }
  };

  const handleStartSimulation = (mode: 'simulasi_20' | 'simulasi_30') => {
    if (onStartSimulationMode) {
      onStartSimulationMode(mode);
    } else {
      onStartQuiz();
    }
  };

  const handleConfirmDeleteSingle = async (attemptId: string) => {
    if (!onDeleteAttempt) return;
    setIsDeleting(true);
    try {
      await onDeleteAttempt(attemptId);
      setConfirmTargetKey(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteStudent = async (student: {
    nickname: string;
    absen: string;
    kelas: string;
  }) => {
    if (!onDeleteStudentAttempts) return;
    setIsDeleting(true);
    try {
      await onDeleteStudentAttempts(student);
      setConfirmTargetKey(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteAll = async () => {
    if (!onDeleteAllAttempts) return;
    setIsDeleting(true);
    try {
      await onDeleteAllAttempts();
      setConfirmDeleteAll(false);
      setConfirmTargetKey(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderSubjectStudentCard = (
    student: SubjectRankedStudent,
    idx: number,
    scopePrefix: string
  ) => {
    const rank = idx + 1;
    const isTopThree = rank <= 3;
    const { topLineColor, classTextColor } = getClassStyling(student.kelas);
    const rankStyle = getRankBadgeStyle(rank);
    const cardConfirmKey = `${scopePrefix}:${student.studentKey}`;
    const isConfirming = isTeacher && confirmTargetKey === cardConfirmKey;

    return (
      <article
        key={`${scopePrefix}-${student.studentKey}-${student.completedAt}`}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
      >
        <div className={`h-[3px] w-full ${topLineColor}`} aria-hidden="true" />

        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className={`font-mono-num flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${rankStyle}`}
            >
              {isTopThree ? (
                <span className="inline-flex items-center gap-1">
                  <Medal className="h-4 w-4" />
                  {rank}
                </span>
              ) : (
                `#${rank}`
              )}
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900">
                {student.nickname}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span className={classTextColor}>Kelas {student.kelas}</span>
                <span aria-hidden="true">·</span>
                <span>Absen {student.absen}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{student.modeLabel}</span>
                {student.attemptCount > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{student.attemptCount}x uji</span>
                  </>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="h-3 w-3" />
                  {formatDuration(student.durationSeconds)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDateTime(student.completedAt)}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-400">Nilai Mapel</div>
              <div className="font-mono-num text-2xl font-bold text-slate-900">
                {student.percentage}
              </div>
              <div className="font-mono-num text-xs text-slate-500">
                {student.correct}/{student.total} benar
              </div>
            </div>

            {isTeacher && (
              <button
                type="button"
                onClick={() =>
                  setConfirmTargetKey(isConfirming ? null : cardConfirmKey)
                }
                aria-label={`Hapus data peringkat ${student.nickname}`}
                title="Hapus data siswa ini"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {isConfirming && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-red-100 bg-red-50/70 px-4 py-2.5 text-xs">
            <span className="font-medium text-red-800">
              Hapus semua data peringkat milik {student.nickname} (Kelas {student.kelas})?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmTargetKey(null)}
                className="rounded-md px-2.5 py-1 font-medium text-slate-600 hover:bg-white"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() =>
                  handleConfirmDeleteStudent({
                    nickname: student.nickname,
                    absen: student.absen,
                    kelas: student.kelas,
                  })
                }
                className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus Siswa'}
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Papan Peringkat Siswa
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Peringkat dipisahkan khusus antara Kelompok Per Mapel (Latihan 40 Soal), Simulasi 20 Soal, dan Simulasi 30 Soal agar penilaian adil.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>Kelas 5A</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-4 rounded-full bg-red-500" aria-hidden="true" />
            <span>Kelas 5B</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{entries.length} Percobaan Tercatat</span>
        </div>
      </div>

      {/* Teacher Management Toolbar */}
      {isTeacher && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900 sm:text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                Mode Guru Aktif · Klik ikon hapus pada kartu siswa untuk menghapus data per siswa, atau hapus semua data peringkat.
              </span>
            </div>

            {entries.length > 0 && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Semua Peringkat</span>
              </button>
            )}
          </div>

          {confirmDeleteAll && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/80 pt-3 text-xs">
              <span className="font-semibold text-red-800">
                Yakin ingin menghapus seluruh {entries.length} data peringkat siswa secara permanen?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDeleteAll(false)}
                  className="rounded-lg bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDeleteAll}
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isDeleting ? 'Menghapus Semua...' : 'Ya, Hapus Semua Data'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode, Subject & Class Filter Bar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Mode papan peringkat">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'grouped'}
              onClick={() => setActiveTab('grouped')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'grouped'
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Kelompok Per Mapel</span>
              <span
                className={`font-mono-num text-[11px] ${
                  activeTab === 'grouped' ? 'text-white/85' : 'text-slate-500'
                }`}
              >
                ({perMapelEntriesCount})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'simulasi_20'}
              onClick={() => setActiveTab('simulasi_20')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'simulasi_20'
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Simulasi 20 Soal</span>
              <span
                className={`font-mono-num text-[11px] ${
                  activeTab === 'simulasi_20' ? 'text-white/85' : 'text-slate-500'
                }`}
              >
                ({simulasi20Entries.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'simulasi_30'}
              onClick={() => setActiveTab('simulasi_30')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'simulasi_30'
                  ? 'bg-[#0284C7] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Simulasi 30 Soal</span>
              <span
                className={`font-mono-num text-[11px] ${
                  activeTab === 'simulasi_30' ? 'text-white/85' : 'text-slate-500'
                }`}
              >
                ({simulasi30Entries.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="leaderboard-class-filter" className="text-xs font-medium text-slate-500">
              Filter Kelas:
            </label>
            <select
              id="leaderboard-class-filter"
              value={kelasFilter}
              onChange={(e) => setKelasFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0284C7] focus:outline-none"
            >
              <option value="semua">Semua Kelas (5A & 5B)</option>
              <option value="5A">Kelas 5A</option>
              <option value="5B">Kelas 5B</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-2.5">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Lihat Peringkat Khusus Mata Pelajaran
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pilih mata pelajaran papan peringkat">
            {SUBJECTS.map((subject) => {
              const isSelected = activeTab === subject.id;
              return (
                <button
                  key={subject.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(subject.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0284C7] font-semibold text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {subject.shortName}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Trophy className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            Belum ada skor yang tercatat
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Jadilah siswa pertama yang menyelesaikan simulasi dan menempati peringkat teratas di The Learning Arena.
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" />
            Mulai Simulasi Sekarang
          </button>
        </div>
      ) : activeTab === 'simulasi_20' || activeTab === 'simulasi_30' ? (
        (() => {
          const isSim30 = activeTab === 'simulasi_30';
          const activeList = isSim30 ? simulasi30Entries : simulasi20Entries;
          const modeTitle = isSim30 ? 'Simulasi Penuh (30 Soal)' : 'Simulasi Lengkap (20 Soal)';
          const modeSubtitle = isSim30
            ? 'Peringkat khusus paket 30 soal (3 soal dari setiap 10 mata pelajaran).'
            : 'Peringkat khusus paket 20 soal (2 soal dari setiap 10 mata pelajaran).';

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{modeTitle}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{modeSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartSimulation(activeTab)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Kerjakan {isSim30 ? '30 Soal' : '20 Soal'}</span>
                </button>
              </div>

              {activeList.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
                  <Users className="mx-auto h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-sm text-slate-600">
                    Belum ada skor tercatat untuk {modeTitle}
                    {kelasFilter !== 'semua' ? ` di Kelas ${kelasFilter}` : ''}.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleStartSimulation(activeTab)}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Mulai {modeTitle}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {activeList.map((entry, idx) => {
                    const rank = idx + 1;
                    const isTopThree = rank <= 3;
                    const { topLineColor, classTextColor } = getClassStyling(entry.kelas);
                    const rankStyle = getRankBadgeStyle(rank);
                    const confirmKey = `${activeTab}:${entry.id}`;
                    const isConfirming = isTeacher && confirmTargetKey === confirmKey;

                    return (
                      <article
                        key={entry.id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
                      >
                        {/* Minimalist class indicator line: green for 5A, red for 5B */}
                        <div className={`h-[3px] w-full ${topLineColor}`} aria-hidden="true" />

                        <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
                          <div className="flex min-w-0 items-center gap-4">
                            <div
                              className={`font-mono-num flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${rankStyle}`}
                            >
                              {isTopThree ? (
                                <span className="inline-flex items-center gap-1">
                                  <Medal className="h-4 w-4" />
                                  {rank}
                                </span>
                              ) : (
                                `#${rank}`
                              )}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-slate-900">
                                {entry.nickname}
                              </h3>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                <span className={classTextColor}>Kelas {entry.kelas}</span>
                                <span aria-hidden="true">·</span>
                                <span>Absen {entry.absen}</span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{entry.modeLabel}</span>
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                                <span className="inline-flex items-center gap-1 font-mono-num">
                                  <Clock className="h-3 w-3" />
                                  {formatDuration(entry.durationSeconds)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{formatDateTime(entry.completedAt)}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <div className="text-right">
                              <div className="text-[11px] font-medium text-slate-400">Skor</div>
                              <div className="font-mono-num text-2xl font-bold text-slate-900">
                                {entry.score}
                              </div>
                              <div className="font-mono-num text-xs text-slate-500">
                                {entry.correctCount}/{entry.totalQuestions} benar
                              </div>
                            </div>

                            {isTeacher && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmTargetKey(isConfirming ? null : confirmKey)
                                }
                                aria-label={`Hapus peringkat ${entry.nickname}`}
                                title="Hapus data peringkat"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {isConfirming && (
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-red-100 bg-red-50/70 px-4 py-2.5 text-xs">
                            <span className="font-medium text-red-800">
                              Pilih hapus untuk {entry.nickname}:
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmTargetKey(null)}
                                className="rounded-md px-2.5 py-1 font-medium text-slate-600 hover:bg-white"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleConfirmDeleteSingle(entry.id)}
                                className="rounded-md border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                              >
                                Hapus Entri Ini
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() =>
                                  handleConfirmDeleteStudent({
                                    nickname: entry.nickname,
                                    absen: entry.absen,
                                    kelas: entry.kelas,
                                  })
                                }
                                className="rounded-md bg-red-600 px-2.5 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                              >
                                Hapus Semua Milik Siswa
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()
      ) : activeTab === 'grouped' ? (
        <div className="space-y-8">
          {groupedBySubject.map(({ subject, rankings }, subIdx) => (
            <div key={subject.id} className="space-y-3.5">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num font-semibold text-[#0284C7]">
                      {String(subIdx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {rankings.length} Siswa Tercatat
                    </span>
                    {rankings.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Unggulan: <strong className="text-slate-800">{rankings[0].nickname}</strong> (Kelas {rankings[0].kelas}, nilai {rankings[0].percentage})
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    {subject.name}
                  </h3>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handlePracticeSubject(subject.id)}
                    className="text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    Latihan Mapel
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab(subject.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] transition-colors hover:text-[#0369A1] whitespace-nowrap shrink-0"
                  >
                    <span>Fokus {subject.shortName}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {rankings.length === 0 ? (
                <p className="py-2 text-xs text-slate-500">
                  Belum ada data Latihan 40 Soal untuk mata pelajaran {subject.name}
                  {kelasFilter !== 'semua' ? ` di Kelas ${kelasFilter}` : ''}.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {rankings.map((student, idx) =>
                    renderSubjectStudentCard(student, idx, `grouped-${subject.id}`)
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Selected Subject Overview */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#0284C7]">
                  Peringkat Khusus Mata Pelajaran
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {selectedSubjectInfo?.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Menampilkan nilai terbaik setiap siswa khusus dari Latihan 40 Soal {selectedSubjectInfo?.name} (terpisah dari Simulasi 20 &amp; 30 Soal).
                </p>
              </div>

              {selectedSubjectInfo && (
                <button
                  type="button"
                  onClick={() => handlePracticeSubject(selectedSubjectInfo.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Latihan 40 Soal {selectedSubjectInfo.shortName}</span>
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-slate-500">Siswa Tercatat</div>
                <div className="font-mono-num mt-0.5 text-lg font-bold text-slate-900">
                  {subjectSummary.count} Siswa
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Rata-Rata Nilai Mapel</div>
                <div className="font-mono-num mt-0.5 text-lg font-bold text-slate-900">
                  {subjectSummary.average}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Murid Paling Unggul</div>
                <div className="mt-0.5 truncate text-lg font-bold text-slate-900">
                  {subjectSummary.topStudent
                    ? `${subjectSummary.topStudent.nickname} (${subjectSummary.topStudent.kelas})`
                    : '—'}
                </div>
              </div>
            </div>
          </div>

          {selectedSubjectRankings.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
              <Trophy className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm text-slate-600">
                Belum ada siswa yang menyelesaikan Latihan 40 Soal untuk {selectedSubjectInfo?.name}
                {kelasFilter !== 'semua' ? ` di Kelas ${kelasFilter}` : ''}.
              </p>
              {selectedSubjectInfo && (
                <button
                  type="button"
                  onClick={() => handlePracticeSubject(selectedSubjectInfo.id)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Kerjakan {selectedSubjectInfo.shortName}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {selectedSubjectRankings.map((student, idx) =>
                renderSubjectStudentCard(student, idx, `subject-${activeTab}`)
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
