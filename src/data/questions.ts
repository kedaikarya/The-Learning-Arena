import { Question, SubjectId, SubjectInfo } from '../types';
import { PANCASILA_QUESTIONS, MATEMATIKA_QUESTIONS } from './bank_pancasila_matematika';
import { IPAS_QUESTIONS, BAHASA_INDONESIA_QUESTIONS } from './bank_ipas_bind';
import { BAHASA_JAWA_QUESTIONS, BAHASA_INGGRIS_QUESTIONS } from './bank_bjawa_binggris';
import { SENI_MUSIK_QUESTIONS, SENI_RUPA_QUESTIONS } from './bank_musik_rupa';
import { PENDIDIKAN_AGAMA_QUESTIONS, PJOK_QUESTIONS } from './bank_agama_pjok';

export const SUBJECTS: SubjectInfo[] = [
  {
    id: 'pancasila',
    name: 'Pendidikan Pancasila',
    shortName: 'Pancasila',
    studyTip: 'Pahami penerapan sila Pancasila, norma di masyarakat, dan sikap menghargai keberagaman.',
  },
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'Matematika',
    studyTip: 'Latih kembali operasi pecahan, perbandingan, keliling/luas bangun datar, dan KPK/FPB.',
  },
  {
    id: 'ipas',
    name: 'IPAS',
    shortName: 'IPAS',
    studyTip: 'Pelajari sifat cahaya dan bunyi, rantai makanan dalam ekosistem, serta kenampakan alam Indonesia.',
  },
  {
    id: 'bahasa_indonesia',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indonesia',
    studyTip: 'Perkuat pemahaman tentang ide pokok paragraf, majas, imbuhan, dan kalimat fakta maupun opini.',
  },
  {
    id: 'bahasa_jawa',
    name: 'Bahasa Jawa',
    shortName: 'B. Jawa',
    studyTip: 'Pelajari unggah-ungguh basa (ngoko lan krama), tembang macapat, lan tegese paribasan.',
  },
  {
    id: 'bahasa_inggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Inggris',
    studyTip: 'Review kosakata rasa makanan, bagian tubuh, kalimat Present Continuous, dan jam dalam bahasa Inggris.',
  },
  {
    id: 'seni_musik',
    name: 'Seni Musik',
    shortName: 'Seni Musik',
    studyTip: 'Pahami tangga nada diatonis mayor-minor, jenis alat musik ritmis dan melodis, serta tempo lagu.',
  },
  {
    id: 'seni_rupa',
    name: 'Seni Rupa',
    shortName: 'Seni Rupa',
    studyTip: 'Pelajari unsur seni rupa (garis, warna, tekstur), prinsip ritme, dan teknik simpul makrame/anyaman.',
  },
  {
    id: 'pendidikan_agama',
    name: 'Pendidikan Agama',
    shortName: 'Agama',
    studyTip: 'Pahami nilai akhlak mulia, jujur, amanah, hidup rukun dalam perbedaan, serta peduli sesama.',
  },
  {
    id: 'pjok',
    name: 'PJOK',
    shortName: 'PJOK',
    studyTip: 'Pelajari kombinasi gerak dasar lokomotor, nonlokomotor, manipulatif, serta menjaga kebugaran jasmani.',
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectInfo> = SUBJECTS.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<SubjectId, SubjectInfo>
);

export const QUESTIONS: Question[] = [
  ...PANCASILA_QUESTIONS,
  ...MATEMATIKA_QUESTIONS,
  ...IPAS_QUESTIONS,
  ...BAHASA_INDONESIA_QUESTIONS,
  ...BAHASA_JAWA_QUESTIONS,
  ...BAHASA_INGGRIS_QUESTIONS,
  ...SENI_MUSIK_QUESTIONS,
  ...SENI_RUPA_QUESTIONS,
  ...PENDIDIKAN_AGAMA_QUESTIONS,
  ...PJOK_QUESTIONS,
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildQuizQuestions(
  mode: 'simulasi_20' | 'simulasi_30' | 'per_mapel',
  subjectId?: SubjectId
): Question[] {
  if (mode === 'per_mapel' && subjectId) {
    // All 40 questions for the chosen subject
    return QUESTIONS.filter((q) => q.subjectId === subjectId);
  }

  const perSubjectCount = mode === 'simulasi_30' ? 3 : 2;
  const selected: Question[] = [];
  for (const subject of SUBJECTS) {
    const subjectQuestions = QUESTIONS.filter((q) => q.subjectId === subject.id);
    selected.push(...shuffleArray(subjectQuestions).slice(0, perSubjectCount));
  }
  return selected;
}
