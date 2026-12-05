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

export class QuestionGenerationError extends Error {
  status?: number;
  retryAfterSeconds?: number;

  constructor(message: string, status?: number, retryAfterSeconds?: number) {
    super(message);
    this.name = 'QuestionGenerationError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function sleepClient(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function requestQuestionBatch(
  mode: QuizConfig['mode'],
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  seedOffset = 0
): Promise<Question[]> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 58_000);

  let response: Response;
  try {
    response = await fetch('/api/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        mode,
        subjects: specs,
        excludePrompts: excludePrompts.slice(0, 40),
        generationSeed: Math.floor(Math.random() * 1_000_000) + seedOffset,
      }),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new QuestionGenerationError(
        'Permintaan generate soal melebihi batas waktu. Silakan coba lagi atau gunakan Bank Soal Bawaan.',
        504
      );
    }
    throw new QuestionGenerationError(
      'Koneksi ke server terputus saat membuat soal. Periksa jaringan lalu coba lagi.'
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  const rawText = await response.text().catch(() => '');
  let data: { questions?: Question[]; error?: string; retryAfterSeconds?: number } = {};
  if (rawText) {
    try {
      data = JSON.parse(rawText) as {
        questions?: Question[];
        error?: string;
        retryAfterSeconds?: number;
      };
    } catch {
      // Non-JSON response (e.g. HTML proxy/timeout page)
    }
  }

  if (!response.ok) {
    if (response.status === 504 || response.status === 502) {
      throw new QuestionGenerationError(
        data.error ||
          'Server membutuhkan waktu terlalu lama untuk merespons. Silakan klik Coba Generate Ulang atau gunakan Bank Soal Bawaan.',
        response.status
      );
    }
    throw new QuestionGenerationError(
      data.error || `Gagal menyusun soal sesuai kisi-kisi (status ${response.status}).`,
      response.status,
      typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : undefined
    );
  }

  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new QuestionGenerationError('Server tidak mengembalikan soal yang valid.');
  }

  return data.questions;
}

async function requestWithShortCooldownRetry(
  mode: QuizConfig['mode'],
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  seedOffset: number
): Promise<Question[]> {
  try {
    return await requestQuestionBatch(mode, specs, excludePrompts, seedOffset);
  } catch (err) {
    if (
      err instanceof QuestionGenerationError &&
      err.status === 429 &&
      err.retryAfterSeconds !== undefined &&
      err.retryAfterSeconds <= 10
    ) {
      await sleepClient((err.retryAfterSeconds + 1) * 1000);
      return requestQuestionBatch(mode, specs, excludePrompts, seedOffset + 101);
    }
    throw err;
  }
}

export async function generateQuestionsByKisiKisi(
  config: QuizConfig,
  subjects: SubjectInfo[],
  excludePrompts: string[] = []
): Promise<Question[]> {
  const specs = buildSpecsFromConfig(config, subjects);

  // For 40-question single-subject practice, run 2 sequential 20-question requests
  // with gentle pacing and prioritize excluding firstHalf prompts on the second half.
  if (config.mode === 'per_mapel' && specs.length === 1 && specs[0].questionCount > 20) {
    const spec = specs[0];
    const half1 = Math.ceil(spec.questionCount / 2);
    const half2 = spec.questionCount - half1;

    const firstHalf = await requestWithShortCooldownRetry(
      config.mode,
      [{ ...spec, questionCount: half1 }],
      excludePrompts,
      0
    );

    await sleepClient(800);

    const nextExclude = [
      ...firstHalf.map((q) => q.prompt),
      ...excludePrompts,
    ].slice(0, 40);

    const secondHalf = await requestWithShortCooldownRetry(
      config.mode,
      [{ ...spec, questionCount: half2 }],
      nextExclude,
      7919
    );

    return [...firstHalf.slice(0, half1), ...secondHalf.slice(0, half2)];
  }

  return requestWithShortCooldownRetry(config.mode, specs, excludePrompts, 0);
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
