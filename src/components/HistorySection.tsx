import React, { useMemo, useState } from 'react';
import { History, Search, TrendingUp, ChevronDown, ChevronUp, Play } from 'lucide-react';
import { QuizAttempt, StudentIdentity } from '../types';
import { formatDateTime, formatDuration } from '../utils/feedback';

interface HistorySectionProps {
  attempts: QuizAttempt[];
  currentIdentity: StudentIdentity;
  isLoading: boolean;
  onStartQuiz: () => void;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  attempts,
  currentIdentity,
  isLoading,
  onStartQuiz,
}) => {
  const [searchName, setSearchName] = useState(currentIdentity.nickname || '');
  const [kelasFilter, setKelasFilter] = useState<string>('semua');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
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

  // Build SVG line points for score trend (up to last 12 attempts)
  const chartPoints = chronological.slice(-12);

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

          {/* Score Trend SVG Chart */}
          {chartPoints.length >= 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#0284C7]" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Grafik Perkembangan Skor ({chartPoints.length} Percobaan Terakhir)
                  </h3>
                </div>
                <span className="text-xs text-slate-500">Skala 0 – 100</span>
              </div>

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 180"
                  className="h-44 w-full min-w-[420px]"
                  role="img"
                  aria-label="Grafik perkembangan nilai siswa"
                >
                  {/* Grid lines */}
                  {[0, 25, 50, 75, 100].map((val) => {
                    const y = 145 - (val / 100) * 120;
                    return (
                      <g key={val}>
                        <line
                          x1={40}
                          y1={y}
                          x2={615}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={val === 0 ? undefined : '4 4'}
                        />
                        <text
                          x={32}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px]"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {/* Connecting polyline */}
                  <polyline
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={chartPoints
                      .map((pt, i) => {
                        const x =
                          chartPoints.length === 1
                            ? 320
                            : 60 + (i / (chartPoints.length - 1)) * 530;
                        const y = 145 - (pt.score / 100) * 120;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />

                  {/* Data nodes */}
                  {chartPoints.map((pt, i) => {
                    const x =
                      chartPoints.length === 1
                        ? 320
                        : 60 + (i / (chartPoints.length - 1)) * 530;
                    const y = 145 - (pt.score / 100) * 120;
                    return (
                      <g key={pt.id}>
                        <circle
                          cx={x}
                          cy={y}
                          r={5}
                          fill="#FFFFFF"
                          stroke="#0284C7"
                          strokeWidth="2.5"
                        />
                        <text
                          x={x}
                          y={y - 10}
                          textAnchor="middle"
                          className="fill-slate-800 text-[11px] font-bold"
                          style={{ fontFamily: 'JetBrains Mono, monospace' }}
                        >
                          {pt.score}
                        </text>
                        <text
                          x={x}
                          y={168}
                          textAnchor="middle"
                          className="fill-slate-500 text-[10px]"
                        >
                          #{i + 1}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Chronological Attempts List */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="divide-y divide-slate-200">
              {filteredAttempts.map((item) => {
                const isExpanded = expandedId === item.id;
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

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="text-[11px] text-slate-400">Skor</div>
                          <div className={`font-mono-num text-xl font-bold ${scoreTone}`}>
                            {item.score}
                          </div>
                        </div>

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
                            <div className="font-mono-num mt-0.5 text-slate-900 font-semibold">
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
