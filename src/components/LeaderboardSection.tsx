import React from 'react';
import { Trophy, Medal, Clock, Play } from 'lucide-react';
import { QuizAttempt } from '../types';
import { formatDateTime, formatDuration } from '../utils/feedback';

interface LeaderboardSectionProps {
  entries: QuizAttempt[];
  isLoading: boolean;
  onStartQuiz: () => void;
}

export const LeaderboardSection: React.FC<LeaderboardSectionProps> = ({
  entries,
  isLoading,
  onStartQuiz,
}) => {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Peringkat 10 Besar
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Sepuluh siswa dengan perolehan skor tertinggi pada simulasi TLA kelas 5.
          </p>
        </div>

        <span className="font-mono-num text-xs text-slate-500">
          {entries.length} / 10 Peringkat Terisi
        </span>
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
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1]"
          >
            <Play className="h-4 w-4 fill-current" />
            Mulai Simulasi Sekarang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map((entry, idx) => {
            const rank = idx + 1;
            const isTopThree = rank <= 3;

            const rankStyle =
              rank === 1
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : rank === 2
                ? 'bg-slate-100 text-slate-700 border-slate-300'
                : rank === 3
                ? 'bg-orange-50 text-orange-700 border-orange-200'
                : 'bg-slate-50 text-slate-600 border-slate-200';

            return (
              <article
                key={entry.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 sm:p-5"
              >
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
                      <span>Kelas {entry.kelas}</span>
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

                <div className="shrink-0 text-right">
                  <div className="text-[11px] font-medium text-slate-400">Skor</div>
                  <div className="font-mono-num text-2xl font-bold text-slate-900">
                    {entry.score}
                  </div>
                  <div className="font-mono-num text-xs text-slate-500">
                    {entry.correctCount}/{entry.totalQuestions} benar
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
