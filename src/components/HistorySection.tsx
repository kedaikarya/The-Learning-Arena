import React, { useMemo, useState } from 'react';
import { History, Search, ChevronDown, ChevronUp, Play, Trash2, ShieldCheck } from 'lucide-react';
import { QuizAttempt, StudentIdentity } from '../types';
import { formatDateTime, formatDuration } from '../utils/feedback';
import { ScoreTrendChart } from './ScoreTrendChart';

interface HistorySectionProps {
  attempts: QuizAttempt[];
  currentIdentity: StudentIdentity;
  isLoading: boolean;
  isTeacher?: boolean;
  onStartQuiz: () => void;
  onDeleteAttempt?: (attemptId: string) => Promise<void>;
  onDeleteAllAttempts?: () => Promise<void>;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  attempts,
  currentIdentity,
  isLoading,
  isTeacher = false,
  onStartQuiz,
  onDeleteAttempt,
  onDeleteAllAttempts,
}) => {
  const [searchName, setSearchName] = useState(
    isTeacher ? '' : currentIdentity.nickname || ''
  );
  const [kelasFilter, setKelasFilter] = useState<string>('semua');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>(['5A', '5B']);
    attempts.forEach((a) => {
      if (a.kelas) set.add(a.kelas.toUpperCase());
    });
    return Array.from(set).sort();
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    return attempts.filter((a) => {
      const matchName = searchName.trim()
        ? a.nickname.toLowerCase().includes(searchName.trim().toLowerCase())
        : true;
      const matchKelas =
        kelasFilter === 'semua' ? true : a.kelas.toLowerCase() === kelasFilter.toLowerCase();
      return matchName && matchKelas;
    });
  }, [attempts, searchName, kelasFilter]);

  // Chronological order (oldest -> newest) for progression chart
  const chronological = useMemo(() => {
    return [...filteredAttempts].sort(
      (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
    );
  }, [filteredAttempts]);

  const stats = useMemo(() => {
    if (filteredAttempts.length === 0) {
      return { total: 0, avg: 0, best: 0, delta: 0 };
    }
    const total = filteredAttempts.length;
    const sum = filteredAttempts.reduce((acc, cur) => acc + cur.score, 0);
    const avg = Math.round(sum / total);
    const best = Math.max(...filteredAttempts.map((a) => a.score));
    const delta =
      chronological.length >= 2
        ? chronological[chronological.length - 1].score - chronological[0].score
        : 0;
    return { total, avg, best, delta };
  }, [filteredAttempts, chronological]);

  const chartPoints = chronological.slice(-12);

  const handleDeleteSingle = async (attemptId: string) => {
    if (!onDeleteAttempt) return;
    setIsDeleting(true);
    try {
      await onDeleteAttempt(attemptId);
      setConfirmDeleteId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!onDeleteAllAttempts) return;
    setIsDeleting(true);
    try {
      await onDeleteAllAttempts();
      setConfirmDeleteAll(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Histori & Perkembangan Nilai
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pantau riwayat latihan soal dan peningkatan skor belajarmu dari waktu ke waktu.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartQuiz}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 fill-current" />
          Latihan Baru
        </button>
      </div>

      {/* Teacher Mode Controls */}
      {isTeacher && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900 sm:text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                Mode Guru Aktif · Kamu dapat memantau dan menghapus seluruh histori nilai siswa.
              </span>
            </div>

            {attempts.length > 0 && onDeleteAllAttempts && (
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Semua Histori</span>
              </button>
            )}
          </div>

          {confirmDeleteAll && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-200/80 pt-3 text-xs">
              <span className="font-semibold text-red-800">
                Yakin hapus seluruh {attempts.length} riwayat nilai siswa?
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
                  onClick={handleDeleteAll}
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isDeleting ? 'Menghapus...' : 'Ya, Hapus Semua'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            placeholder="Cari berdasarkan nama panggilan siswa..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {searchName && (
            <button
              type="button"
              onClick={() => setSearchName('')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Tampilkan Semua
            </button>
          )}
          <select
            aria-label="Filter berdasarkan kelas"
            value={kelasFilter}
            onChange={(e) => setKelasFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0284C7] focus:outline-none"
          >
            <option value="semua">Semua Kelas</option>
            {uniqueClasses.map((k) => (
              <option key={k} value={k}>
                Kelas {k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : filteredAttempts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <History className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            {attempts.length === 0
              ? 'Belum ada riwayat pengerjaan kuis'
              : 'Tidak ada riwayat untuk pencarian ini'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {attempts.length === 0
              ? 'Setelah menyelesaikan satu simulasi TLA, seluruh riwayat nilaimu akan muncul di sini.'
              : 'Coba hapus kata kunci nama atau pilih filter Semua Kelas.'}
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Total Latihan</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-slate-900">
                {stats.total}x
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Rata-Rata Skor</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-slate-900">
                {stats.avg}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Skor Tertinggi</div>
              <div className="font-mono-num mt-1 text-2xl font-bold text-emerald-700">
                {stats.best}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Tren Perubahan</div>
              <div
                className={`font-mono-num mt-1 text-2xl font-bold ${
                  stats.delta >= 0 ? 'text-[#0284C7]' : 'text-amber-600'
                }`}
              >
                {stats.delta > 0 ? `+${stats.delta}` : stats.delta}
              </div>
            </div>
          </div>

          {/* Score Trend Recharts Visualization */}
          {chartPoints.length >= 1 && <ScoreTrendChart attempts={chronological} />}

          {/* Chronological Attempts List */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="divide-y divide-slate-200">
              {filteredAttempts.map((item) => {
                const isExpanded = expandedId === item.id;
                const isConfirmingDelete = isTeacher && confirmDeleteId === item.id;
                const scoreTone =
                  item.score >= 75
                    ? 'text-emerald-700'
                    : item.score >= 60
                    ? 'text-amber-700'
                    : 'text-red-700';

                return (
                  <div key={item.id} className="p-4 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {item.nickname}
                          </span>
                          <span className="text-xs text-slate-500">
                            Kelas {item.kelas} · Absen {item.absen}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{item.modeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {item.correctCount}/{item.totalQuestions} benar
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {formatDuration(item.durationSeconds)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateTime(item.completedAt)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-[11px] text-slate-400">Skor</div>
                          <div className={`font-mono-num text-xl font-bold ${scoreTone}`}>
                            {item.score}
                          </div>
                        </div>

                        {isTeacher && onDeleteAttempt && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(isConfirmingDelete ? null : item.id)
                            }
                            aria-label={`Hapus riwayat ${item.nickname}`}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}

                        {item.subjectBreakdown && item.subjectBreakdown.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : item.id)}
                            aria-label="Lihat detail per mata pelajaran"
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isConfirmingDelete && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs">
                        <span className="font-medium text-red-800">
                          Hapus riwayat nilai ini ({item.nickname} · Skor {item.score})?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md bg-white px-2.5 py-1 font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteSingle(item.id)}
                            className="rounded-md bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                          </button>
                        </div>
                      </div>
                    )}

                    {isExpanded && item.subjectBreakdown && (
                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-5">
                        {item.subjectBreakdown.map((sub) => (
                          <div
                            key={sub.subjectId}
                            className="rounded-lg bg-slate-50 px-3 py-2 text-xs"
                          >
                            <div className="truncate font-medium text-slate-700">
                              {sub.subjectName}
                            </div>
                            <div className="font-mono-num mt-0.5 font-semibold text-slate-900">
                              {sub.correct}/{sub.total} ({sub.percentage}%)
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
