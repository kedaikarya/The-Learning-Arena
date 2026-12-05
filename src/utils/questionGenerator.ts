import { QUESTIONS } from '../data/questions';
import { Question, QuizConfig, SubjectInfo } from '../types';

interface SubjectGenerationSpec {
  subjectId: string;
  subjectName: string;
  studyTip: string;
  kisiKisi: string[];
  questionCount: number;
}

function buildSpecsFromConfig(
  config: QuizConfig,
  subjects: SubjectInfo[]
): SubjectGenerationSpec[] {
  if (config.mode === 'per_mapel') {
    const targetSubject =
      subjects.find((s) => s.id === (config.subjectId || 'pancasila')) || subjects[0];
    return [
      {
        subjectId: targetSubject.id,
        subjectName: targetSubject.name,
        studyTip: targetSubject.studyTip,
        kisiKisi: targetSubject.kisiKisi,
        questionCount: 40,
      },
    ];
  }

  const perSubjectCount = config.mode === 'simulasi_30' ? 3 : 2;
  return subjects.map((subject) => ({
    subjectId: subject.id,
    subjectName: subject.name,
    studyTip: subject.studyTip,
    kisiKisi: subject.kisiKisi,
    questionCount: perSubjectCount,
  }));
}

export async function generateQuestionsByKisiKisi(
  config: QuizConfig,
  subjects: SubjectInfo[],
  excludePrompts: string[] = []
): Promise<Question[]> {
  const specs = buildSpecsFromConfig(config, subjects);

  const response = await fetch('/api/generate-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: config.mode,
      subjects: specs,
      excludePrompts: excludePrompts.slice(0, 40),
      generationSeed: Math.floor(Math.random() * 1_000_000),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    questions?: Question[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      data.error || `Gagal menyusun soal sesuai kisi-kisi (status ${response.status}).`
    );
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error('Server tidak mengembalikan soal yang valid.');
  }

  return data.questions;
}

function tokenizeKisiKisi(subject: SubjectInfo): string[] {
  const combined = `${subject.studyTip} ${subject.kisiKisi.join(' ')}`.toLowerCase();
  const stopWords = new Set([
    'yang',
    'dan',
    'atau',
    'dalam',
    'pada',
    'untuk',
    'dengan',
    'dari',
    'serta',
    'secara',
    'sesuai',
    'siswa',
    'kelas',
    'materi',
    'dapat',
    'mengenal',
    'memahami',
    'menentukan',
  ]);
  return Array.from(
    new Set(
      combined
        .split(/[^a-z0-9]+/i)
        .filter((word) => word.length >= 3 && !stopWords.has(word))
    )
  );
}

function shuffleWithOptions(q: Question): Question {
  const tagged = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    ...q,
    id: `${q.id}-r${Math.random().toString(36).slice(2, 6)}`,
    options: [tagged[0].text, tagged[1].text, tagged[2].text, tagged[3].text],
    correctIndex: Math.max(0, tagged.findIndex((t) => t.isCorrect)) as 0 | 1 | 2 | 3,
  };
}

export function buildKisiKisiBankQuestions(
  config: QuizConfig,
  subjects: SubjectInfo[],
  excludePrompts: string[] = []
): Question[] {
  const excludeSet = new Set(excludePrompts.map((p) => p.trim().toLowerCase()));

  const pickForSubject = (subject: SubjectInfo, count: number): Question[] => {
    const keywords = tokenizeKisiKisi(subject);
    const pool = QUESTIONS.filter((q) => q.subjectId === subject.id);

    const scored = pool.map((q) => {
      const haystack = `${q.topic} ${q.prompt} ${q.explanation}`.toLowerCase();
      let relevance = 0;
      for (const kw of keywords) {
        if (haystack.includes(kw)) relevance += 1;
      }
      const isExcluded = excludeSet.has(q.prompt.trim().toLowerCase());
      return {
        q,
        relevance,
        isExcluded,
        tie: Math.random(),
      };
    });

    scored.sort((a, b) => {
      if (a.isExcluded !== b.isExcluded) return a.isExcluded ? 1 : -1;
      if (b.relevance !== a.relevance) return b.relevance - a.relevance;
      return a.tie - b.tie;
    });

    return scored.slice(0, count).map((item) => shuffleWithOptions(item.q));
  };

  if (config.mode === 'per_mapel') {
    const targetSubject =
      subjects.find((s) => s.id === (config.subjectId || 'pancasila')) || subjects[0];
    return pickForSubject(targetSubject, 40);
  }

  const perSubjectCount = config.mode === 'simulasi_30' ? 3 : 2;
  const selected: Question[] = [];
  for (const subject of subjects) {
    selected.push(...pickForSubject(subject, perSubjectCount));
  }
  return selected;
}
