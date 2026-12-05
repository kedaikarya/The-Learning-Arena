import { SUBJECT_MAP } from '../data/questions';
import { SubjectBreakdown } from '../types';

export interface AutoFeedback {
  tierLabel: string;
  headline: string;
  summary: string;
  tone: 'excellent' | 'good' | 'fair' | 'needs_practice';
  strongSubjects: SubjectBreakdown[];
  weakSubjects: SubjectBreakdown[];
  recommendations: { subjectName: string; tip: string }[];
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function generateAutoFeedback(
  nickname: string,
  score: number,
  breakdown: SubjectBreakdown[]
): AutoFeedback {
  const strongSubjects = breakdown.filter((b) => b.percentage >= 75);
  const weakSubjects = breakdown.filter((b) => b.percentage < 75);

  const recommendations = weakSubjects.map((b) => ({
    subjectName: b.subjectName,
    tip: SUBJECT_MAP[b.subjectId]?.studyTip || 'Pelajari kembali materi dan catatan semester ini.',
  }));

  if (score >= 90) {
    return {
      tierLabel: 'Istimewa',
      headline: `Hebat sekali, ${nickname}! Penguasaan materimu sangat matang.`,
      summary:
        'Kamu sudah memahami hampir seluruh materi Sumatif Akhir Semester kelas 5 dengan sangat baik. Pertahankan ketelitian saat membaca soal agar hasil ujian sesungguhnya semakin maksimal.',
      tone: 'excellent',
      strongSubjects,
      weakSubjects,
      recommendations,
    };
  }

  if (score >= 75) {
    return {
      tierLabel: 'Baik',
      headline: `Bagus, ${nickname}! Pemahamanmu sudah melampaui target minimal.`,
      summary:
        weakSubjects.length > 0
          ? `Sebagian besar materi sudah kamu kuasai. Fokuskan ulang belajarmu pada ${weakSubjects
              .map((w) => w.subjectName)
              .join(', ')} agar nilaimu makin tinggi.`
          : 'Kamu konsisten menjawab benar di berbagai mata pelajaran. Terus berlatih soal cerita dan pemahaman bacaan.',
      tone: 'good',
      strongSubjects,
      weakSubjects,
      recommendations,
    };
  }

  if (score >= 60) {
    return {
      tierLabel: 'Cukup',
      headline: `Cukup baik, ${nickname}! Sedikit lagi menuju nilai tuntas optimal.`,
      summary:
        'Kamu sudah memiliki dasar yang cukup, tetapi masih ada beberapa konsep penting yang perlu diulang. Periksa pembahasan soal di bawah untuk melihat bagian yang keliru.',
      tone: 'fair',
      strongSubjects,
      weakSubjects,
      recommendations,
    };
  }

  return {
    tierLabel: 'Perlu Latihan',
    headline: `Tetap semangat, ${nickname}! Latihan ini langkah awal untuk makin siap.`,
    summary:
      'Jangan berkecil hati. Gunakan hasil simulasi ini sebagai panduan belajar. Baca pembahasan setiap soal satu per satu, lalu coba kerjakan simulasi ulang.',
    tone: 'needs_practice',
    strongSubjects,
    weakSubjects,
    recommendations,
  };
}
