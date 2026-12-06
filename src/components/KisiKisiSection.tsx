import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Play,
  ArrowRight,
  Pencil,
  Save,
  Plus,
  Trash2,
  RotateCcw,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  Copy,
  Check,
} from 'lucide-react';
import { SubjectId, SubjectInfo } from '../types';

interface KisiKisiSectionProps {
  subjects: SubjectInfo[];
  customizedSubjectIds?: Set<SubjectId>;
  initialSubjectId?: SubjectId | 'all';
  isTeacher?: boolean;
  onStartSubject: (subjectId: SubjectId) => void;
  onStartFullSimulation: () => void;
  onSaveSubjectKisiKisi?: (
    subjectId: SubjectId,
    studyTip: string,
    kisiKisi: string[]
  ) => Promise<void>;
  onResetSubjectKisiKisi?: (subjectId: SubjectId) => Promise<void>;
}

export const KisiKisiSection: React.FC<KisiKisiSectionProps> = ({
  subjects,
  customizedSubjectIds,
  initialSubjectId = 'all',
  isTeacher = false,
  onStartSubject,
  onStartFullSimulation,
  onSaveSubjectKisiKisi,
  onResetSubjectKisiKisi,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>(initialSubjectId);
  const [editingSubjectId, setEditingSubjectId] = useState<SubjectId | null>(null);
  const [draftStudyTip, setDraftStudyTip] = useState('');
  const [draftIndicators, setDraftIndicators] = useState<string[]>([]);
  const [editError, setEditError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [copiedSubjectId, setCopiedSubjectId] = useState<SubjectId | null>(null);

  const handleCopyKisiKisi = async (subject: SubjectInfo) => {
    const lines = [
      `KISI-KISI: ${subject.name.toUpperCase()} (KELAS 5 SD)`,
      `Fokus Belajar: ${subject.studyTip}`,
      '',
      'Indikator Kisi-Kisi Materi:',
      ...subject.kisiKisi.map((indicator, idx) => `${idx + 1}. ${indicator}`),
    ];
    const textToCopy = lines.join('\n');

    let succeeded = false;
    if (navigator?.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(textToCopy);
        succeeded = true;
      } catch {
        // Fall back to execCommand below
      }
    }

    if (!succeeded) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        textArea.setAttribute('readonly', '');
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        succeeded = document.execCommand('copy');
        textArea.remove();
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
    }

    if (succeeded) {
      setCopiedSubjectId(subject.id);
      setTimeout(() => {
        setCopiedSubjectId(null);
      }, 2000);
    }
  };

  useEffect(() => {
    setSelectedSubject(initialSubjectId);
  }, [initialSubjectId]);

  useEffect(() => {
    if (!isTeacher) {
      setEditingSubjectId(null);
      setEditError('');
    }
  }, [isTeacher]);

  const startEditing = (subject: SubjectInfo) => {
    setEditingSubjectId(subject.id);
    setDraftStudyTip(subject.studyTip);
    setDraftIndicators([...subject.kisiKisi]);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingSubjectId(null);
    setEditError('');
  };

  const handleMoveIndicator = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draftIndicators.length) return;
    const copy = [...draftIndicators];
    [copy[index], copy[targetIndex]] = [copy[targetIndex], copy[index]];
    setDraftIndicators(copy);
  };

  const handleSave = async (subjectId: SubjectId) => {
    if (!onSaveSubjectKisiKisi) return;
    const cleanTip = draftStudyTip.trim();
    const cleanList = draftIndicators.map((item) => item.trim()).filter(Boolean);

    if (cleanTip.length < 5) {
      setEditError('Fokus belajar minimal berisi 5 karakter.');
      return;
    }
    if (cleanList.length === 0) {
      setEditError('Minimal harus ada 1 indikator kisi-kisi materi.');
      return;
    }
    if (cleanList.some((item) => item.length < 3)) {
      setEditError('Setiap indikator kisi-kisi minimal berisi 3 karakter.');
      return;
    }

    setEditError('');
    setIsSaving(true);
    try {
      await onSaveSubjectKisiKisi(subjectId, cleanTip, cleanList);
      setEditingSubjectId(null);
    } catch {
      setEditError('Gagal menyimpan perubahan kisi-kisi. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async (subjectId: SubjectId) => {
    if (!onResetSubjectKisiKisi) return;
    setIsSaving(true);
    try {
      await onResetSubjectKisiKisi(subjectId);
      setEditingSubjectId(null);
    } finally {
      setIsSaving(false);
    }
  };

  const displayedSubjects =
    selectedSubject === 'all'
      ? subjects
      : subjects.filter((subject) => subject.id === selectedSubject);

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Kisi-Kisi Materi Per Mata Pelajaran
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Panduan pokok materi yang diujikan pada Simulasi Sumatif Akhir Semester Kelas 5.
            Pelajari setiap indikator sebelum memulai latihan 40 soal per mata pelajaran.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartFullSimulation}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4 fill-current" />
          Mulai Simulasi TLA
        </button>
      </div>

      {/* Teacher Mode Notice */}
      {isTeacher && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs font-medium text-emerald-900 sm:text-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Mode Guru Aktif · Klik <strong>Edit Kisi-kisi</strong> pada mata pelajaran manapun untuk mengubah fokus belajar atau daftar indikator.
            </span>
          </div>
        </div>
      )}

      {/* Subject Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter mata pelajaran">
          <button
            type="button"
            role="tab"
            aria-selected={selectedSubject === 'all'}
            onClick={() => setSelectedSubject('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedSubject === 'all'
                ? 'bg-[#0284C7] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            Semua Mapel ({subjects.length})
          </button>

          {subjects.map((subject) => {
            const isActive = selectedSubject === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedSubject(subject.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0284C7] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {subject.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Kisi-kisi Cards */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          displayedSubjects.length > 1 && editingSubjectId === null
            ? 'lg:grid-cols-2'
            : 'max-w-3xl'
        }`}
      >
        {displayedSubjects.map((subject) => {
          const subjectIndex = subjects.findIndex((item) => item.id === subject.id) + 1;
          const isEditingThis = isTeacher && editingSubjectId === subject.id;
          const isCustomized = customizedSubjectIds?.has(subject.id);

          return (
            <article
              key={subject.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-num font-semibold text-[#0284C7]">
                        {String(subjectIndex).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">40 Soal Pilihan Ganda</span>
                      {isCustomized && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-emerald-700">Diedit Guru</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {subject.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyKisiKisi(subject)}
                      title={`Salin kisi-kisi ${subject.name}`}
                      aria-label={`Salin kisi-kisi ${subject.name}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-2xs transition-all ${
                        copiedSubjectId === subject.id
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-[#0284C7] hover:bg-sky-50 hover:text-[#0284C7]'
                      }`}
                    >
                      {copiedSubjectId === subject.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Salin Kisi-Kisi</span>
                        </>
                      )}
                    </button>
                    <BookOpenCheck className="hidden h-5 w-5 text-slate-400 sm:block" />
                  </div>
                </div>

                {isEditingThis ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <label
                        htmlFor={`tip-${subject.id}`}
                        className="mb-1 block text-xs font-semibold text-slate-700"
                      >
                        Fokus Belajar
                      </label>
                      <textarea
                        id={`tip-${subject.id}`}
                        rows={2}
                        maxLength={300}
                        value={draftStudyTip}
                        onChange={(e) => setDraftStudyTip(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Indikator Kisi-Kisi ({draftIndicators.length}/15)
                        </span>
                        {draftIndicators.length < 15 && (
                          <button
                            type="button"
                            onClick={() => setDraftIndicators((prev) => [...prev, ''])}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:text-[#0369A1]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Indikator
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        {draftIndicators.map((indicator, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="font-mono-num w-5 text-xs font-semibold text-slate-400 shrink-0">
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <input
                              type="text"
                              maxLength={300}
                              value={indicator}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftIndicators((prev) =>
                                  prev.map((item, idx) => (idx === i ? val : item))
                                );
                              }}
                              placeholder={`Indikator kisi-kisi ke-${i + 1}`}
                              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={i === 0}
                              onClick={() => handleMoveIndicator(i, -1)}
                              aria-label="Geser indikator ke atas"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={i === draftIndicators.length - 1}
                              onClick={() => handleMoveIndicator(i, 1)}
                              aria-label="Geser indikator ke bawah"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={draftIndicators.length <= 1}
                              onClick={() =>
                                setDraftIndicators((prev) =>
                                  prev.filter((_, idx) => idx !== i)
                                )
                              }
                              aria-label="Hapus indikator"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {editError && (
                      <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                        {editError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div>
                        {isCustomized && (
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => handleReset(subject.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset ke Bawaan</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={cancelEditing}
                          className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSave(subject.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{isSaving ? 'Menyimpan...' : 'Simpan Kisi-Kisi'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      <span className="font-semibold text-slate-800">Fokus belajar: </span>
                      {subject.studyTip}
                    </p>

                    <div className="mt-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Indikator Kisi-Kisi Materi
                      </h3>
                      <ol className="mt-2.5 space-y-2">
                        {subject.kisiKisi.map((indicator, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                          >
                            <span className="font-mono-num mt-0.5 text-xs font-semibold text-slate-400 shrink-0">
                              {String(i + 1).padStart(2, '0')}
                            </span>
                            <span>{indicator}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </>
                )}
              </div>

              {!isEditingThis && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="font-mono-num text-xs text-slate-500">
                    {subject.kisiKisi.length} Pokok Bahasan
                  </span>

                  <div className="flex items-center gap-2.5">
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => startEditing(subject)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#0284C7]" />
                        <span>Edit Kisi-kisi</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onStartSubject(subject.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1] whitespace-nowrap shrink-0"
                    >
                      <span>Latihan 40 Soal</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
