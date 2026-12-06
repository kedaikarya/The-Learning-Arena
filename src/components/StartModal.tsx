import React, { useEffect, useState } from 'react';
import { X, Play, BookOpen, Layers } from 'lucide-react';
import { SUBJECTS } from '../data/questions';
import {
  QuestionFormatPreference,
  QuizConfig,
  QuizMode,
  StudentIdentity,
  SubjectId,
  SubjectInfo,
} from '../types';
import { playStartQuizSound } from '../utils/soundEffects';

interface StartModalProps {
  isOpen: boolean;
  subjects?: SubjectInfo[];
  initialIdentity: StudentIdentity;
  initialConfig: QuizConfig;
  onClose: () => void;
  onStart: (identity: StudentIdentity, config: QuizConfig) => void;
}

const CLASS_OPTIONS = ['5A', '5B'] as const;

export const StartModal: React.FC<StartModalProps> = ({
  isOpen,
  subjects = SUBJECTS,
  initialIdentity,
  initialConfig,
  onClose,
  onStart,
}) => {
  const normalizedInitialClass = initialIdentity.kelas === '5B' ? '5B' : '5A';
  const [nickname, setNickname] = useState(initialIdentity.nickname);
  const [absen, setAbsen] = useState(initialIdentity.absen);
  const [kelas, setKelas] = useState<string>(normalizedInitialClass);
  const [mode, setMode] = useState<QuizMode>(initialConfig.mode);
  const [subjectId, setSubjectId] = useState<SubjectId>(initialConfig.subjectId || 'pancasila');
  const [questionFormat, setQuestionFormat] = useState<QuestionFormatPreference>(
    initialConfig.questionFormat || 'mixed'
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialConfig.mode);
      if (initialConfig.subjectId) {
        setSubjectId(initialConfig.subjectId);
      }
      setQuestionFormat(initialConfig.questionFormat || 'mixed');
      setError('');
    }
  }, [isOpen, initialConfig]);

  if (!isOpen) return null;

  const selectedSubjectInfo = subjects.find((s) => s.id === subjectId) || subjects[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    const cleanAbsen = absen.trim();
    const cleanKelas = kelas.trim();

    if (!cleanName) {
      setError('Nama panggilan wajib diisi terlebih dahulu.');
      return;
    }
    if (!cleanAbsen) {
      setError('Nomor absen wajib diisi.');
      return;
    }
    if (!cleanKelas) {
      setError('Kelas wajib diisi.');
      return;
    }

    setError('');
    playStartQuizSound();
    onStart(
      { nickname: cleanName, absen: cleanAbsen, kelas: cleanKelas },
      {
        mode,
        subjectId: mode === 'per_mapel' ? subjectId : undefined,
        questionFormat: mode === 'per_mapel' ? questionFormat : 'single_choice_only',
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="start-modal-title" className="text-lg font-bold text-slate-900">
              Mulai Simulasi TLA Kelas 5
            </h2>
            <p className="text-xs text-slate-500">
              Isi identitas dirimu sebelum mengerjakan latihan soal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela mulai"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#0284C7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Student Identity */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="student-nickname"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                Nama Panggilan
              </label>
              <input
                id="student-nickname"
                type="text"
                maxLength={35}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Contoh: Alya, Bima, Raka"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="student-absen"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Nomor Absen
                </label>
                <input
                  id="student-absen"
                  type="number"
                  min={1}
                  max={60}
                  value={absen}
                  onChange={(e) => setAbsen(e.target.value)}
                  placeholder="Contoh: 12"
                  className="font-mono-num w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="student-kelas"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Kelas
                </label>
                <select
                  id="student-kelas"
                  value={kelas}
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                >
                  {CLASS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      Kelas {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quiz Mode */}
          <div className="border-t border-slate-200 pt-4">
            <span className="mb-2 block text-sm font-semibold text-slate-800">
              Pilih Paket Soal
            </span>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setMode('simulasi_20')}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                  mode === 'simulasi_20'
                    ? 'border-[#0284C7] bg-[#0284C7]/5'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Layers
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    mode === 'simulasi_20' ? 'text-[#0284C7]' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Simulasi TLA Lengkap (20 Soal)
                    </span>
                    <span className="font-mono-num text-xs text-slate-500">10 Mapel</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Mencakup 2 soal pilihan ganda dari setiap 10 mata pelajaran.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('simulasi_30')}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                  mode === 'simulasi_30'
                    ? 'border-[#0284C7] bg-[#0284C7]/5'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Layers
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    mode === 'simulasi_30' ? 'text-[#0284C7]' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Simulasi TLA Penuh (30 Soal)
                    </span>
                    <span className="font-mono-num text-xs text-slate-500">10 Mapel</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Paket lengkap 3 soal dari setiap 10 mata pelajaran untuk uji pemahaman menyeluruh.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('per_mapel')}
                className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                  mode === 'per_mapel'
                    ? 'border-[#0284C7] bg-[#0284C7]/5'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <BookOpen
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    mode === 'per_mapel' ? 'text-[#0284C7]' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      Latihan 1 Mata Pelajaran
                    </span>
                    <span className="font-mono-num text-xs text-slate-500">40 Soal</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Fokus melatih 40 soal satu mata pelajaran (bisa campuran PG, Isian Singkat & Drag-Drop, atau PG saja).
                  </p>
                </div>
              </button>
            </div>

            {mode === 'per_mapel' && (
              <div className="mt-3 space-y-2.5">
                <div>
                  <label
                    htmlFor="subject-select"
                    className="mb-1 block text-xs font-medium text-slate-600"
                  >
                    Pilih Mata Pelajaran
                  </label>
                  <select
                    id="subject-select"
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">
                    Variasi Jenis Soal (40 Soal)
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setQuestionFormat('mixed')}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        questionFormat === 'mixed'
                          ? 'border-[#0284C7] bg-[#0284C7]/6 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        Campuran (Rekomendasi)
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        28 PG · 6 Isian · 6 Drag & Drop
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuestionFormat('single_choice_only')}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        questionFormat === 'single_choice_only'
                          ? 'border-[#0284C7] bg-[#0284C7]/6 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        Pilihan Ganda Saja
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        40 Soal Pilihan Ganda klasik
                      </div>
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Kisi-Kisi Materi {selectedSubjectInfo.shortName}:
                  </div>
                  <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-600">
                    {selectedSubjectInfo.kisiKisi.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono-num text-[11px] font-semibold text-slate-400 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Soal akan dibuat otomatis sesuai kisi-kisi terbaru yang tersimpan, dan bisa digenerate ulang kapan saja.
            </p>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] focus-visible:outline-2 focus-visible:outline-[#0284C7] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              Mulai Kuis
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
