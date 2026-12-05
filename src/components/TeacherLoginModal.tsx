import React, { useState } from 'react';
import {
  X,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  Trash2,
  Pencil,
  History,
  BookOpen,
} from 'lucide-react';
import { verifyTeacherCode } from '../utils/teacherAuth';

interface TeacherLoginModalProps {
  isOpen: boolean;
  isTeacher: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onLogout: () => void;
  onNavigate?: (target: 'kisi_kisi' | 'leaderboard' | 'history') => void;
}

export const TeacherLoginModal: React.FC<TeacherLoginModalProps> = ({
  isOpen,
  isTeacher,
  onClose,
  onLoginSuccess,
  onLogout,
  onNavigate,
}) => {
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Masukkan kode guru terlebih dahulu.');
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      const ok = await verifyTeacherCode(code);
      if (ok) {
        setCode('');
        onLoginSuccess();
        onClose();
      } else {
        setError('Kode guru tidak sesuai. Periksa kembali kode aksesmu.');
      }
    } catch {
      setError('Gagal memverifikasi kode guru. Coba lagi.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            {isTeacher ? (
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            ) : (
              <Lock className="h-5 w-5 text-[#0284C7]" />
            )}
            <div>
              <h2 id="teacher-modal-title" className="text-lg font-bold text-slate-900">
                {isTeacher ? 'Mode Guru Aktif' : 'Login Guru'}
              </h2>
              <p className="text-xs text-slate-500">
                {isTeacher
                  ? 'Hak akses penuh untuk mengelola peringkat dan kisi-kisi.'
                  : 'Masukkan kode guru untuk membuka hak akses penuh.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela guru"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isTeacher ? (
          <div className="space-y-5 p-6">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900">
              Kamu sedang masuk sebagai <strong>Guru (Hak Akses Penuh)</strong>. Semua kontrol
              pengelolaan data sudah terbuka di setiap halaman.
            </div>

            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>Hapus data peringkat per siswa, per entri, atau hapus semua data.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>Edit fokus belajar dan indikator kisi-kisi tiap mata pelajaran.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <History className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>Kelola seluruh riwayat nilai siswa di halaman Histori Nilai.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span>Lihat pratinjau kunci jawaban saat menguji soal simulasi.</span>
              </div>
            </div>

            {onNavigate && (
              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('leaderboard');
                    onClose();
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Peringkat
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('kisi_kisi');
                    onClose();
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Edit Kisi-kisi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('history');
                    onClose();
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Histori
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4" />
                Keluar Mode Guru
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <div>
              <label
                htmlFor="teacher-access-code"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                Kode Akses Guru
              </label>
              <div className="relative">
                <input
                  id="teacher-access-code"
                  type={showCode ? 'text' : 'password'}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Masukkan kode guru"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowCode((prev) => !prev)}
                  aria-label={showCode ? 'Sembunyikan kode' : 'Tampilkan kode'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                Setelah masuk, guru dapat menghapus peringkat siswa, mengedit kisi-kisi, dan mengakses seluruh fitur pengelolaan.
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
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isVerifying}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0284C7] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Lock className="h-4 w-4" />
                {isVerifying ? 'Memeriksa...' : 'Masuk Sebagai Guru'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
