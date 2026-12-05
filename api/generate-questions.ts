import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface SubjectGenerationSpec {
  subjectId: string;
  subjectName: string;
  studyTip: string;
  kisiKisi: string[];
  questionCount: number;
}

const VALID_SUBJECT_IDS = new Set([
  'pancasila',
  'matematika',
  'ipas',
  'bahasa_indonesia',
  'bahasa_jawa',
  'bahasa_inggris',
  'seni_musik',
  'seni_rupa',
  'pendidikan_agama',
  'pjok',
]);

function cleanOptionText(raw: string): string {
  return raw
    .trim()
    .replace(/^[A-Da-d][\.\)\:\-]\s+/, '')
    .trim();
}

function shuffleQuestionOptions(rawOptions: string[], rawCorrectIndex: number) {
  const normalized = rawOptions.slice(0, 4).map((opt) => cleanOptionText(String(opt || '')));
  while (normalized.length < 4) {
    normalized.push(`Pilihan ${normalized.length + 1}`);
  }
  const safeCorrectIdx = rawCorrectIndex >= 0 && rawCorrectIndex <= 3 ? rawCorrectIndex : 0;
  const tagged = normalized.map((text, idx) => ({ text, isCorrect: idx === safeCorrectIdx }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  const nextCorrectIndex = Math.max(0, tagged.findIndex((t) => t.isCorrect)) as 0 | 1 | 2 | 3;
  return {
    options: [tagged[0].text, tagged[1].text, tagged[2].text, tagged[3].text] as [
      string,
      string,
      string,
      string,
    ],
    correctIndex: nextCorrectIndex,
  };
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function generateBatch(
  ai: GoogleGenAI,
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  seed: number,
  note: string
) {
  const totalCount = specs.reduce((acc, s) => acc + s.questionCount, 0);
  const subjectBriefs = specs
    .map((spec) => {
      const indicators = spec.kisiKisi.map((item, idx) => `   ${idx + 1}. ${item}`).join('\n');
      return `- subjectId: "${spec.subjectId}" (${spec.subjectName}) -> WAJIB tepat ${spec.questionCount} soal.\n  Fokus belajar: ${spec.studyTip}\n  Kisi-kisi materi:\n${indicators}`;
    })
    .join('\n\n');

  const avoidBlock =
    excludePrompts.length > 0
      ? `\nHINDARI membuat soal yang sama atau mirip dengan:\n${excludePrompts
          .slice(0, 30)
          .map((p, i) => `${i + 1}. ${p}`)
          .join('\n')}\n`
      : '';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Buat tepat ${totalCount} soal pilihan ganda (4 opsi) untuk Kelas 5 SD (Simulasi Sumatif Akhir Semester).
${note}
Setiap soal harus mengacu langsung pada indikator kisi-kisi berikut dan tersebar merata:
${subjectBriefs}
${avoidBlock}`,
    config: {
      systemInstruction:
        'Kamu adalah guru ahli penyusun soal Sumatif Akhir Semester Kelas 5 SD. Keluarkan hanya JSON array yang valid sesuai schema.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      seed,
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subjectId: { type: Type.STRING },
            topic: { type: Type.STRING },
            prompt: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctIndex: { type: Type.INTEGER },
            explanation: { type: Type.STRING },
          },
          required: ['subjectId', 'topic', 'prompt', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
    subjectId?: string;
    topic?: string;
    prompt?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Model tidak mengembalikan daftar soal.');
  }

  const allowedIds = new Set(specs.map((s) => s.subjectId));
  const fallbackSubjectId = specs[0].subjectId;
  const nonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  return parsed
    .filter((item) => item && typeof item.prompt === 'string' && item.prompt.trim().length > 5)
    .map((item, idx) => {
      const subId =
        item.subjectId && allowedIds.has(item.subjectId) ? item.subjectId : fallbackSubjectId;
      const shuffled = shuffleQuestionOptions(
        Array.isArray(item.options) ? item.options : [],
        typeof item.correctIndex === 'number' ? Math.round(item.correctIndex) : 0
      );
      return {
        id: `gen-${subId}-${nonce}-${idx}`,
        subjectId: subId,
        topic: String(item.topic || 'Materi Kisi-Kisi').trim().slice(0, 80),
        prompt: String(item.prompt).trim(),
        options: shuffled.options,
        correctIndex: shuffled.correctIndex,
        explanation: String(
          item.explanation || 'Pelajari kembali indikator kisi-kisi terkait materi ini.'
        ).trim(),
      };
    });
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return sendJson(res, 500, {
      error: 'GEMINI_API_KEY belum tersedia di server. Gunakan bank soal bawaan atau atur Environment Variable.',
    });
  }

  try {
    const body = (await readJsonBody(req)) as {
      subjects?: SubjectGenerationSpec[];
      excludePrompts?: string[];
      generationSeed?: number;
    };

    if (!body || !Array.isArray(body.subjects) || body.subjects.length === 0 || body.subjects.length > 10) {
      return sendJson(res, 400, { error: 'Daftar mata pelajaran & kisi-kisi tidak valid.' });
    }

    const specs: SubjectGenerationSpec[] = [];
    let total = 0;

    for (const rawSpec of body.subjects) {
      const subjectId = String(rawSpec.subjectId || '').trim();
      if (!VALID_SUBJECT_IDS.has(subjectId)) {
        return sendJson(res, 400, { error: `Mata pelajaran tidak valid: ${subjectId}` });
      }
      const count = Math.max(1, Math.min(40, Math.round(Number(rawSpec.questionCount) || 2)));
      total += count;
      const kisiKisi = Array.isArray(rawSpec.kisiKisi)
        ? rawSpec.kisiKisi.map((k) => String(k || '').trim().slice(0, 350)).filter((k) => k.length >= 2).slice(0, 15)
        : [];
      if (kisiKisi.length === 0) {
        return sendJson(res, 400, { error: `Kisi-kisi ${subjectId} kosong.` });
      }
      specs.push({
        subjectId,
        subjectName: String(rawSpec.subjectName || subjectId).trim().slice(0, 60),
        studyTip: String(rawSpec.studyTip || '').trim().slice(0, 350),
        kisiKisi,
        questionCount: count,
      });
    }

    if (total < 1 || total > 40) {
      return sendJson(res, 400, { error: 'Total soal harus antara 1 sampai 40.' });
    }

    const excludePrompts = Array.isArray(body.excludePrompts)
      ? body.excludePrompts.map((p) => String(p || '').trim().slice(0, 160)).filter(Boolean).slice(0, 40)
      : [];

    const seed =
      typeof body.generationSeed === 'number' && Number.isFinite(body.generationSeed)
        ? Math.abs(Math.round(body.generationSeed)) % 1000000
        : Math.floor(Math.random() * 1000000);

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    let questions;
    if (specs.length === 1 && specs[0].questionCount > 20) {
      const spec = specs[0];
      const half1 = Math.ceil(spec.questionCount / 2);
      const half2 = spec.questionCount - half1;
      const midInd = Math.max(1, Math.ceil(spec.kisiKisi.length / 2));
      const ind1 = spec.kisiKisi.slice(0, midInd);
      const ind2 = spec.kisiKisi.slice(midInd).length > 0 ? spec.kisiKisi.slice(midInd) : spec.kisiKisi;
      const [b1, b2] = await Promise.all([
        generateBatch(ai, [{ ...spec, kisiKisi: ind1, questionCount: half1 }], excludePrompts, seed, 'Bagian 1'),
        generateBatch(ai, [{ ...spec, kisiKisi: ind2, questionCount: half2 }], excludePrompts, seed + 7919, 'Bagian 2'),
      ]);
      questions = [...b1.slice(0, half1), ...b2.slice(0, half2)];
    } else if (specs.length > 5) {
      const mid = Math.ceil(specs.length / 2);
      const [b1, b2] = await Promise.all([
        generateBatch(ai, specs.slice(0, mid), excludePrompts, seed, 'Kelompok A'),
        generateBatch(ai, specs.slice(mid), excludePrompts, seed + 3571, 'Kelompok B'),
      ]);
      questions = [...b1, ...b2];
    } else {
      questions = await generateBatch(ai, specs, excludePrompts, seed, '');
    }

    return sendJson(res, 200, { questions });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal membuat soal dari kisi-kisi.';
    return sendJson(res, 500, { error: message });
  }
}
