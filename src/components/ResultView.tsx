import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  RefreshCw,
  Trophy,
  History,
  Lightbulb,
} from 'lucide-react';
import { SUBJECT_MAP } from '../data/questions';
import { Question, QuestionAnswer, QuizAttempt } from '../types';
import { formatDuration, generateAutoFeedback } from '../utils/feedback';
import {
  evaluateQuestionAnswer,
  getQuestionType,
  getQuestionTypeLabel,
} from '../utils/questionEvaluator';
import { MathVisualFigure } from './MathVisualFigure';

interface ResultViewProps {
  attempt: QuizAttempt;
  questions: Question[];
  answers: Record<string, QuestionAnswer>;
  onRetry: () => void;
  onRegenerate?: () => void;
  onGoLeaderboard: () => void;
  onGoHistory: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const ResultView: React.FC<ResultViewProps> = ({
  attempt,
  questions,
  answers,
  onRetry,
  onRegenerate,
  onGoLeaderboard,
  onGoHistory,
}) => {
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'correct'>('all');

  const feedback = generateAutoFeedback(
    attempt.nickname,
    attempt.score,
    attempt.subjectBreakdown
  );

  const filteredQuestions = questions.filter((q) => {
    const isCorrect = evaluateQuestionAnswer(q, answers[q.id]);
    if (reviewFilter === 'wrong') return !isCorrect;
    if (reviewFilter === 'correct') return isCorrect;
    return true;
  });

  const toneConfig = {
    excellent: {
      accentText: 'text-emerald-700',
      surface: 'bg-emerald-50 border-emerald-200',
    },
    good: {
      accentText: 'text-[#0284C7]',
      surface: 'bg-sky-50 border-sky-200',
    },
    fair: {
      accentText: 'text-amber-700',
      surface: 'bg-amber-50 border-amber-200',
    },
    needs_practice: {
      accentText: 'text-red-700',
      surface: 'bg-red-50 border-red-200',
    },
  }[feedback.tone];

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      {/* Score Summary Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{attempt.nickname}</span>
              <span aria-hidden="true">·</span>
              <span>Absen {attempt.absen}</span>
              <span aria-hidden="true">·</span>
              <span>Kelas {attempt.kelas}</span>
              <span aria-hidden="true">·</span>
              <span>{attempt.modeLabel}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Hasil Simulasi TLA Selesai
            </h1>
            <p className="text-sm text-slate-600">
              Berikut adalah skor akhir dan umpan balik otomatis berdasarkan jawabanmu.
            </p>
          </div>

          <div className="flex items-center gap-5 rounded-xl border border-slate-200 bg-slate-50 px-6 py-4 shrink-0">
            <div>
              <div className="text-xs font-medium text-slate-500">Skor Akhir</div>
              <div className="font-mono-num text-4xl font-bold text-slate-900">
                {attempt.score}
              </div>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Award className={`h-4 w-4 ${toneConfig.accentText}`} />
                <span className={toneConfig.accentText}>{feedback.tierLabel}</span>
              </div>
              <div className="font-mono-num">
                {attempt.correctCount}/{attempt.totalQuestions} Benar
              </div>
              <div className="font-mono-num">Waktu {formatDuration(attempt.durationSeconds)}</div>
            </div>
          </div>
        </div>

        {/* Automatic Feedback Banner */}
        <div className={`mt-6 rounded-xl border p-5 ${toneConfig.surface}`}>
          <h2 className={`text-base font-bold ${toneConfig.accentText}`}>{feedback.headline}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{feedback.summary}</p>

          {feedback.recommendations.length > 0 && (
            <div className="mt-4 border-t border-slate-900/10 pt-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <Lightbulb className="h-4 w-4 text-amber-600" />
                <span>Saran Materi untuk Dipelajari Lagi</span>
              </div>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                {feedback.recommendations.map((rec) => (
                  <li key={rec.subjectName}>
                    <span className="font-semibold text-slate-900">{rec.subjectName}:</span>{' '}
                    {rec.tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Quick Next Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4" />
              Generate Soal Baru
            </button>
          )}
          <button
            type="button"
            onClick={onRetry}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              onRegenerate
                ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            Pilih Paket Lain
          </button>
          <button
            type="button"
            onClick={onGoLeaderboard}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Trophy className="h-4 w-4 text-amber-600" />
            Lihat Papan Peringkat
          </button>
          <button
            type="button"
            onClick={onGoHistory}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <History className="h-4 w-4 text-slate-500" />
            Lihat Histori Nilai
          </button>
        </div>
      </section>

      {/* Per-Subject Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-slate-900">Capaian Per Mata Pelajaran</h2>
        <p className="mt-1 text-xs text-slate-500">
          Persentase ketepatan jawaban pada masing-masing mata pelajaran.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {attempt.subjectBreakdown.map((item) => {
            const isGood = item.percentage >= 75;
            return (
              <div key={item.subjectId} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.subjectName}</span>
                  <span className="font-mono-num text-xs text-slate-600">
                    {item.correct}/{item.total} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isGood ? 'bg-emerald-600' : item.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pembahasan Jawaban */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Pembahasan Soal</h2>
            <p className="text-xs text-slate-500">
              Cocokkan jawabanmu dengan kunci dan penjelasan singkat.
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: 'all', label: `Semua (${questions.length})` },
              {
                id: 'wrong',
                label: `Keliru (${attempt.totalQuestions - attempt.correctCount})`,
              },
              { id: 'correct', label: `Benar (${attempt.correctCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id as 'all' | 'wrong' | 'correct')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  reviewFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-200">
          {filteredQuestions.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Tidak ada soal pada kategori filter ini.
            </p>
          ) : (
            filteredQuestions.map((q) => {
              const rawAnswer = answers[q.id];
              const qType = getQuestionType(q);
              const isCorrect = evaluateQuestionAnswer(q, rawAnswer);
              const subject = SUBJECT_MAP[q.subjectId];
              const questionNumber = questions.findIndex((item) => item.id === q.id) + 1;

              return (
                <div key={q.id} className="py-5 first:pt-2 last:pb-0">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-num font-semibold text-slate-800">
                        Soal {questionNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{subject.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.topic}</span>
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {getQuestionTypeLabel(qType)}
                      </span>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        isCorrect ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Benar</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          <span>Perlu Diperbaiki</span>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-sm font-medium leading-relaxed text-slate-900">{q.prompt}</p>

                  <MathVisualFigure subjectId={q.subjectId} visual={q.mathVisual} compact />

                  {qType === 'single_choice' && (
                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <span className="text-slate-500">Jawaban Kamu: </span>
                        <span
                          className={`font-semibold ${
                            isCorrect ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {typeof rawAnswer === 'number' && q.options?.[rawAnswer] !== undefined
                            ? `${OPTION_LETTERS[rawAnswer]}. ${q.options[rawAnswer]}`
                            : 'Tidak dijawab'}
                        </span>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                        <span className="text-slate-600">Kunci Jawaban: </span>
                        <span className="font-semibold text-emerald-800">
                          {OPTION_LETTERS[q.correctIndex ?? 0]}.{' '}
                          {q.options?.[q.correctIndex ?? 0] || ''}
                        </span>
                      </div>
                    </div>
                  )}

                  {qType === 'fill_blank' && (
                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <span className="text-slate-500">Jawaban Kamu: </span>
                        <span
                          className={`font-semibold ${
                            isCorrect ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {typeof rawAnswer === 'string' && rawAnswer.trim()
                            ? rawAnswer.trim()
                            : 'Tidak dijawab'}
                        </span>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                        <span className="text-slate-600">Kunci Jawaban: </span>
                        <span className="font-semibold text-emerald-800">
                          {q.acceptedAnswers?.[0] || '-'}
                        </span>
                      </div>
                    </div>
                  )}

                  {qType === 'drag_drop' && (
                    <div className="mt-3 space-y-1.5 text-xs">
                      {(q.pairs || []).map((pair) => {
                        const userMap =
                          rawAnswer && typeof rawAnswer === 'object' && !Array.isArray(rawAnswer)
                            ? (rawAnswer as Record<string, string>)
                            : {};
                        const userMatch = userMap[pair.id];
                        const pairOk = userMatch === pair.match;
                        return (
                          <div
                            key={pair.id}
                            className="flex flex-col justify-between gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:flex-row sm:items-center"
                          >
                            <span className="font-medium text-slate-800">{pair.prompt}</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-semibold ${
                                  pairOk ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                Jawaban: {userMatch || 'Kosong'}
                              </span>
                              {!pairOk && (
                                <span className="font-semibold text-emerald-800">
                                  (Benar: {pair.match})
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">Pembahasan: </span>
                    {q.explanation}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
