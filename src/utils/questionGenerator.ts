import { QUESTIONS } from '../data/questions';
import { Question, QuestionType, QuizConfig, SubjectInfo } from '../types';
import { getQuestionType } from './questionEvaluator';

interface SubjectGenerationSpec {
  subjectId: string;
  subjectName: string;
  studyTip: string;
  kisiKisi: string[];
  questionCount: number;
}

function isMixedPerMapel(config: QuizConfig): boolean {
  return config.mode === 'per_mapel' && (config.questionFormat || 'mixed') === 'mixed';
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
        questionCount: isMixedPerMapel(config) ? 28 : 40,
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
      // Non-JSON response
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

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function prepareQuestionForSession(q: Question): Question {
  const qType = getQuestionType(q);
  const freshId = `${q.id}-r${Math.random().toString(36).slice(2, 6)}`;

  if (qType === 'drag_drop') {
    const pairs = q.pairs || [];
    const originalMatches = pairs.map((p) => p.match);
    let shuffled = shuffleArray(originalMatches);
    // Avoid leaving all answers in identical vertical alignment when >= 2 pairs exist
    if (
      originalMatches.length >= 2 &&
      shuffled.every((val, idx) => val === originalMatches[idx])
    ) {
      shuffled = [...originalMatches.slice(1), originalMatches[0]];
    }
    return {
      ...q,
      id: freshId,
      type: 'drag_drop',
      shuffledMatches: shuffled,
    };
  }

  if (qType === 'fill_blank') {
    return {
      ...q,
      id: freshId,
      type: 'fill_blank',
    };
  }

  const rawOptions = q.options || ['', '', '', ''];
  const tagged = rawOptions.map((text, idx) => ({
    text,
    isCorrect: idx === (q.correctIndex ?? 0),
  }));
  const shuffledOpts = shuffleArray(tagged);

  return {
    ...q,
    id: freshId,
    type: 'single_choice',
    options: [
      shuffledOpts[0].text,
      shuffledOpts[1].text,
      shuffledOpts[2].text,
      shuffledOpts[3].text,
    ],
    correctIndex: Math.max(0, shuffledOpts.findIndex((t) => t.isCorrect)) as 0 | 1 | 2 | 3,
  };
}

function pickFromBankByType(
  subject: SubjectInfo,
  targetType: QuestionType,
  count: number,
  excludeSet: Set<string>
): Question[] {
  const keywords = tokenizeKisiKisi(subject);
  const pool = QUESTIONS.filter(
    (q) => q.subjectId === subject.id && getQuestionType(q) === targetType
  );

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

  return scored.slice(0, count).map((item) => prepareQuestionForSession(item.q));
}

function interleaveMixedQuestions(
  singleChoices: Question[],
  fillBlanks: Question[],
  dragDrops: Question[]
): Question[] {
  const result: Question[] = [];
  const sc = [...singleChoices];
  const fb = [...fillBlanks];
  const dd = [...dragDrops];

  // Spread interactive questions evenly across the 40-question set
  let turn = 0;
  while (sc.length > 0 || fb.length > 0 || dd.length > 0) {
    // Take 2 single choice questions
    for (let i = 0; i < 2 && sc.length > 0; i++) {
      const next = sc.shift();
      if (next) result.push(next);
    }
    // Alternate between fill_blank and drag_drop
    if (turn % 2 === 0) {
      if (fb.length > 0) result.push(fb.shift()!);
      else if (dd.length > 0) result.push(dd.shift()!);
    } else {
      if (dd.length > 0) result.push(dd.shift()!);
      else if (fb.length > 0) result.push(fb.shift()!);
    }
    turn += 1;
  }

  return result;
}

export async function generateQuestionsByKisiKisi(
  config: QuizConfig,
  subjects: SubjectInfo[],
  excludePrompts: string[] = []
): Promise<Question[]> {
  const specs = buildSpecsFromConfig(config, subjects);
  const excludeSet = new Set(excludePrompts.map((p) => p.trim().toLowerCase()));

  let singleChoiceResult: Question[];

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

    singleChoiceResult = [...firstHalf.slice(0, half1), ...secondHalf.slice(0, half2)].map(
      (q) => ({ ...q, type: 'single_choice' as const })
    );
  } else {
    singleChoiceResult = (
      await requestWithShortCooldownRetry(config.mode, specs, excludePrompts, 0)
    ).map((q) => ({ ...q, type: 'single_choice' as const }));
  }

  if (isMixedPerMapel(config)) {
    const targetSubject =
      subjects.find((s) => s.id === (config.subjectId || 'pancasila')) || subjects[0];
    const fillBlanks = pickFromBankByType(targetSubject, 'fill_blank', 6, excludeSet);
    const dragDrops = pickFromBankByType(targetSubject, 'drag_drop', 6, excludeSet);
    const neededPg = Math.max(0, 40 - fillBlanks.length - dragDrops.length);
    return interleaveMixedQuestions(
      singleChoiceResult.slice(0, neededPg),
      fillBlanks,
      dragDrops
    );
  }

  return singleChoiceResult;
}

export function buildKisiKisiBankQuestions(
  config: QuizConfig,
  subjects: SubjectInfo[],
  excludePrompts: string[] = []
): Question[] {
  const excludeSet = new Set(excludePrompts.map((p) => p.trim().toLowerCase()));

  if (config.mode === 'per_mapel') {
    const targetSubject =
      subjects.find((s) => s.id === (config.subjectId || 'pancasila')) || subjects[0];

    if (isMixedPerMapel(config)) {
      const fillBlanks = pickFromBankByType(targetSubject, 'fill_blank', 6, excludeSet);
      const dragDrops = pickFromBankByType(targetSubject, 'drag_drop', 6, excludeSet);
      const neededPg = Math.max(0, 40 - fillBlanks.length - dragDrops.length);
      const singleChoices = pickFromBankByType(targetSubject, 'single_choice', neededPg, excludeSet);
      return interleaveMixedQuestions(singleChoices, fillBlanks, dragDrops);
    }

    return pickFromBankByType(targetSubject, 'single_choice', 40, excludeSet);
  }

  const perSubjectCount = config.mode === 'simulasi_30' ? 3 : 2;
  const selected: Question[] = [];
  for (const subject of subjects) {
    selected.push(...pickFromBankByType(subject, 'single_choice', perSubjectCount, excludeSet));
  }
  return selected;
}
