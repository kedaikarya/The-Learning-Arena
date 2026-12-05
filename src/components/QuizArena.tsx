import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle2, Clock, Eye, RefreshCw } from 'lucide-react';
import { SUBJECT_MAP } from '../data/questions';
import { Question, StudentIdentity } from '../types';
import { formatDuration } from '../utils/feedback';
import { playNextQuestionSound } from '../utils/soundEffects';
import { MathVisualFigure } from './MathVisualFigure';

interface QuizArenaProps {
  identity: StudentIdentity;
  questions: Question[];
  modeLabel: string;
  isTeacher?: boolean;
  questionSourceNotice?: string | null;
  onRegenerateQuestions?: () => void;
  onFinish: (answers: Record<string, number>, durationSeconds: number) => void;
  onCancel: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizArena: React.FC<QuizArenaProps> = ({
  identity,
  questions,
  modeLabel,
  isTeacher = false,
  questionSourceNotice,
  onRegenerateQuestions,
  onFinish,
  onCancel,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [showTeacherKey, setShowTeacherKey] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const subjectInfo = SUBJECT_MAP[currentQuestion.subjectId];

  const handleSelectOption = (optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmSubmit) return;
      if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmSubmit, currentQuestion.id, questions.length]);

  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Session Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{identity.nickname}</span>
          <span aria-hidden="true">·</span>
          <span>Absen {identity.absen}</span>
          <span aria-hidden="true">·</span>
          <span>Kelas {identity.kelas}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-500">{modeLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Clock className="h-4 w-4 text-slate-500" />
            <span className="font-mono-num">{formatDuration(elapsedSeconds)}</span>
          </div>
          {onRegenerateQuestions && (
            <button
              type="button"
              onClick={() => {
                if (answeredCount > 0) {
                  setConfirmRegenerate(true);
                } else {
                  onRegenerateQuestions();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#0284C7]" />
              <span>Generate Ulang Soal</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            Keluar
          </button>
        </div>
      </div>

      {questionSourceNotice && (
        <p className="mb-4 text-xs text-slate-500">{questionSourceNotice}</p>
      )}

      {/* Progress Line */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
          <span>
            Soal <span className="font-mono-num font-semibold text-slate-900">{currentIndex + 1}</span> dari{' '}
            <span className="font-mono-num font-semibold text-slate-900">{questions.length}</span>
          </span>
          <span>
            Terjawab{' '}
            <span className="font-mono-num font-semibold text-slate-900">{answeredCount}</span> /{' '}
            <span className="font-mono-num">{questions.length}</span>
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-[#0284C7] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Question Card */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#0284C7]">{subjectInfo.name}</span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.topic}</span>
              </div>

              {isTeacher && (
                <button
                  type="button"
                  onClick={() => setShowTeacherKey((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{showTeacherKey ? 'Sembunyikan Kunci' : 'Kunci Guru'}</span>
                </button>
              )}
            </div>

            <h2 className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
              {currentQuestion.prompt}
            </h2>

            <MathVisualFigure
              subjectId={currentQuestion.subjectId}
              visual={currentQuestion.mathVisual}
            />

            <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
              {currentQuestion.options.map((optionText, idx) => {
                const isSelected = answers[currentQuestion.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex min-h-[52px] w-full items-start gap-3.5 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#0284C7] ${
                      isSelected
                        ? 'border-[#0284C7] bg-[#0284C7]/6 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`font-mono-num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                        isSelected
                          ? 'bg-[#0284C7] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm leading-relaxed sm:text-[15px]">{optionText}</span>
                  </button>
                );
              })}
            </div>

            {isTeacher && showTeacherKey && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-950">
                <div>
                  <span className="font-semibold">Kunci Jawaban: </span>
                  <span className="font-bold">
                    {OPTION_LETTERS[currentQuestion.correctIndex]}.{' '}
                    {currentQuestion.options[currentQuestion.correctIndex]}
                  </span>
                </div>
                <p className="mt-1 text-emerald-900">{currentQuestion.explanation}</p>
              </div>
            )}

            {/* Bottom Navigation */}
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                Sebelumnya
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    playNextQuestionSound();
                    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  Selanjutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Selesai & Kumpulkan
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <div className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Navigasi Nomor Soal</h3>
            <p className="mt-1 text-xs text-slate-500">
              Klik nomor untuk berpindah soal dengan cepat.
            </p>

            <div className="mt-4 grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Soal nomor ${idx + 1}`}
                    className={`font-mono-num flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'border-[#0284C7] bg-[#0284C7] text-white'
                        : isAnswered
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span>Aktif: Biru</span>
              <span aria-hidden="true">·</span>
              <span>Terjawab: Hijau</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              Kumpulkan Jawaban ({answeredCount}/{questions.length})
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmSubmit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Kumpulkan Jawaban?</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {unansweredCount > 0
                ? `Masih ada ${unansweredCount} soal yang belum kamu jawab. Yakin ingin menyelesaikan simulasi sekarang?`
                : `Semua ${questions.length} soal sudah kamu jawab. Kumpulkan sekarang untuk melihat skor dan umpan balik otomatis.`}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Periksa Lagi
              </button>
              <button
                type="button"
                onClick={() => onFinish(answers, Math.max(1, elapsedSeconds))}
                className="rounded-lg bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
              >
                Ya, Kumpulkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regenerate Questions Confirmation Dialog */}
      {confirmRegenerate && onRegenerateQuestions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Generate Ulang Soal?</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Soal baru akan dibuat ulang sesuai kisi-kisi materi aktif. Jawaban yang sudah kamu pilih pada set soal saat ini akan direset.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRegenerate(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmRegenerate(false);
                  onRegenerateQuestions();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
              >
                <RefreshCw className="h-4 w-4" />
                Ya, Generate Ulang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
