import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  Eye,
  RefreshCw,
  GripVertical,
  RotateCcw,
  X,
} from 'lucide-react';
import { SUBJECT_MAP } from '../data/questions';
import { Question, QuestionAnswer, StudentIdentity } from '../types';
import { formatDuration } from '../utils/feedback';
import { playNextQuestionSound } from '../utils/soundEffects';
import {
  formatCorrectAnswerDisplay,
  getQuestionType,
  getQuestionTypeLabel,
  isQuestionAnswered,
} from '../utils/questionEvaluator';
import { MathVisualFigure } from './MathVisualFigure';

interface QuizArenaProps {
  identity: StudentIdentity;
  questions: Question[];
  modeLabel: string;
  isTeacher?: boolean;
  questionSourceNotice?: string | null;
  onRegenerateQuestions?: () => void;
  onFinish: (answers: Record<string, QuestionAnswer>, durationSeconds: number) => void;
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
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [showTeacherKey, setShowTeacherKey] = useState(false);

  // Interactive drag-and-drop & tap-to-pair states
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [draggedChip, setDraggedChip] = useState<string | null>(null);
  const [dragOverPairId, setDragOverPairId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setSelectedChip(null);
    setDraggedChip(null);
    setDragOverPairId(null);
  }, [currentIndex]);

  const currentQuestion = questions[currentIndex];
  const currentType = getQuestionType(currentQuestion);
  const answeredCount = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const unansweredCount = questions.length - answeredCount;
  const subjectInfo = SUBJECT_MAP[currentQuestion.subjectId];

  const handleSelectOption = (optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleFillBlankChange = (value: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  const currentDragMap: Record<string, string> = useMemo(() => {
    const raw = answers[currentQuestion.id];
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      return raw as Record<string, string>;
    }
    return {};
  }, [answers, currentQuestion.id]);

  const availableMatchChips = useMemo(() => {
    if (currentType !== 'drag_drop') return [];
    const pairs = currentQuestion.pairs || [];
    const allMatches =
      currentQuestion.shuffledMatches && currentQuestion.shuffledMatches.length === pairs.length
        ? currentQuestion.shuffledMatches
        : pairs.map((p) => p.match);
    const usedSet = new Set(Object.values(currentDragMap));
    return allMatches.filter((m) => !usedSet.has(m));
  }, [currentType, currentQuestion.pairs, currentQuestion.shuffledMatches, currentDragMap]);

  const assignChipToPair = (pairId: string, chipText: string) => {
    setAnswers((prev) => {
      const existing = prev[currentQuestion.id];
      const nextMap: Record<string, string> =
        existing && typeof existing === 'object' && !Array.isArray(existing)
          ? { ...(existing as Record<string, string>) }
          : {};

      // Remove this chip if it was previously placed on another slot
      for (const key of Object.keys(nextMap)) {
        if (nextMap[key] === chipText) {
          delete nextMap[key];
        }
      }
      nextMap[pairId] = chipText;
      return {
        ...prev,
        [currentQuestion.id]: nextMap,
      };
    });
    setSelectedChip(null);
    setDraggedChip(null);
    setDragOverPairId(null);
  };

  const clearPairSlot = (pairId: string) => {
    setAnswers((prev) => {
      const existing = prev[currentQuestion.id];
      if (!existing || typeof existing !== 'object' || Array.isArray(existing)) return prev;
      const nextMap = { ...(existing as Record<string, string>) };
      delete nextMap[pairId];
      return {
        ...prev,
        [currentQuestion.id]: nextMap,
      };
    });
  };

  const resetAllPairs = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
    setSelectedChip(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmSubmit || confirmRegenerate) return;
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isTyping = activeTag === 'input' || activeTag === 'textarea';
      if (isTyping) return;

      if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (currentType === 'single_choice' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmSubmit, confirmRegenerate, currentQuestion.id, currentType, questions.length]);

  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);
  const typeBadgeStyle =
    currentType === 'fill_blank'
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : currentType === 'drag_drop'
      ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
      : 'border-sky-200 bg-sky-50 text-[#0369A1]';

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
                <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${typeBadgeStyle}`}>
                  {getQuestionTypeLabel(currentType)}
                </span>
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

            {/* TYPE 1: SINGLE CHOICE */}
            {currentType === 'single_choice' && (
              <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
                {(currentQuestion.options || []).map((optionText, idx) => {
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
            )}

            {/* TYPE 2: FILL IN THE BLANK */}
            {currentType === 'fill_blank' && (
              <div className="mt-6 space-y-3">
                <label
                  htmlFor={`fill-blank-${currentQuestion.id}`}
                  className="block text-xs font-semibold text-slate-700"
                >
                  Ketik Jawaban Singkatmu:
                </label>
                <div className="relative">
                  <input
                    id={`fill-blank-${currentQuestion.id}`}
                    type="text"
                    autoComplete="off"
                    value={typeof answers[currentQuestion.id] === 'string' ? (answers[currentQuestion.id] as string) : ''}
                    onChange={(e) => handleFillBlankChange(e.target.value)}
                    placeholder={currentQuestion.answerPlaceholder || 'Ketik jawaban di sini...'}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                  />
                  {typeof answers[currentQuestion.id] === 'string' &&
                    (answers[currentQuestion.id] as string).length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleFillBlankChange('')}
                        aria-label="Hapus ketikan jawaban"
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                </div>
                {currentQuestion.hintText && (
                  <p className="text-xs text-slate-500">
                    Petunjuk: {currentQuestion.hintText}
                  </p>
                )}
              </div>
            )}

            {/* TYPE 3: DRAG & DROP (plus Tap-to-Pair) */}
            {currentType === 'drag_drop' && (
              <div className="mt-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Seret kartu jawaban ke kotak pasangan yang sesuai, atau klik kartu lalu klik kotaknya.
                  </p>
                  {Object.keys(currentDragMap).length > 0 && (
                    <button
                      type="button"
                      onClick={resetAllPairs}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset Pasangan
                    </button>
                  )}
                </div>

                {/* Available Draggable / Tappable Cards */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Pilihan Kartu Jawaban ({availableMatchChips.length} tersisa)
                  </div>
                  {availableMatchChips.length === 0 ? (
                    <p className="py-2 text-xs font-medium text-emerald-700">
                      Semua kartu jawaban sudah ditempatkan pada pasangannya.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {availableMatchChips.map((chipText) => {
                        const isPicked = selectedChip === chipText;
                        return (
                          <button
                            key={chipText}
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              setDraggedChip(chipText);
                              setSelectedChip(chipText);
                              e.dataTransfer.setData('text/plain', chipText);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              setDraggedChip(null);
                              setDragOverPairId(null);
                            }}
                            onClick={() =>
                              setSelectedChip((prev) => (prev === chipText ? null : chipText))
                            }
                            className={`inline-flex cursor-grab items-center gap-1.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-all active:cursor-grabbing sm:text-sm ${
                              isPicked
                                ? 'border-[#0284C7] bg-[#0284C7] text-white shadow-sm'
                                : 'border-slate-300 bg-white text-slate-800 hover:border-[#0284C7] hover:bg-sky-50'
                            }`}
                          >
                            <GripVertical
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isPicked ? 'text-white/80' : 'text-slate-400'
                              }`}
                            />
                            <span>{chipText}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Target Matching Slots */}
                <div className="space-y-2.5">
                  {(currentQuestion.pairs || []).map((pair, idx) => {
                    const placedMatch = currentDragMap[pair.id];
                    const isOver = dragOverPairId === pair.id;
                    const canTapAssign = Boolean(selectedChip);

                    return (
                      <div
                        key={pair.id}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverPairId !== pair.id) {
                            setDragOverPairId(pair.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverPairId === pair.id) {
                            setDragOverPairId(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const dropped =
                            draggedChip || e.dataTransfer.getData('text/plain') || selectedChip;
                          if (dropped) {
                            assignChipToPair(pair.id, dropped);
                          }
                          setDragOverPairId(null);
                        }}
                        className={`grid grid-cols-1 gap-2.5 rounded-xl border p-3 transition-colors sm:grid-cols-12 sm:items-center ${
                          isOver
                            ? 'border-[#0284C7] bg-sky-50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 sm:col-span-6">
                          <span className="font-mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-100 text-[11px] font-bold text-slate-600">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-medium leading-snug text-slate-900">
                            {pair.prompt}
                          </span>
                        </div>

                        <div className="sm:col-span-6">
                          {placedMatch ? (
                            <div
                              onClick={() => {
                                if (selectedChip && selectedChip !== placedMatch) {
                                  assignChipToPair(pair.id, selectedChip);
                                }
                              }}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold sm:text-sm ${
                                canTapAssign
                                  ? 'cursor-pointer border-[#0284C7] bg-sky-50 text-[#0369A1]'
                                  : 'border-sky-200 bg-sky-50/70 text-[#0369A1]'
                              }`}
                            >
                              <span className="leading-snug">{placedMatch}</span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  clearPairSlot(pair.id);
                                }}
                                aria-label={`Lepas pasangan ${pair.prompt}`}
                                className="rounded p-1 text-slate-400 hover:bg-white hover:text-red-600 shrink-0"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedChip) {
                                  assignChipToPair(pair.id, selectedChip);
                                }
                              }}
                              className={`flex min-h-[42px] w-full items-center justify-center rounded-lg border border-dashed px-3 py-2 text-center text-xs transition-colors ${
                                canTapAssign
                                  ? 'border-[#0284C7] bg-sky-50/60 font-semibold text-[#0284C7] hover:bg-sky-100/70'
                                  : 'border-slate-300 bg-slate-50 text-slate-400'
                              }`}
                            >
                              {canTapAssign
                                ? `Klik untuk taruh "${selectedChip}"`
                                : 'Seret atau klik kartu lalu taruh di sini'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {isTeacher && showTeacherKey && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs leading-relaxed text-emerald-950">
                <div>
                  <span className="font-semibold">Kunci Jawaban: </span>
                  <span className="font-bold">{formatCorrectAnswerDisplay(currentQuestion)}</span>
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
                const isAnswered = isQuestionAnswered(q, answers[q.id]);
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
