import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface SubjectGenerationSpec {
  subjectId: string;
  subjectName: string;
  studyTip: string;
  kisiKisi: string[];
  questionCount: number;
}

interface GeneratedQuestionItem {
  id: string;
  subjectId: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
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

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia di server. Periksa pengaturan Secrets atau gunakan bank soal bawaan.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function cleanOptionText(raw: string): string {
  return raw
    .trim()
    .replace(/^[A-Da-d][\.\)\:\-]\s+/, '')
    .trim();
}

function shuffleQuestionOptions(
  rawOptions: string[],
  rawCorrectIndex: number
): { options: [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const normalized = rawOptions.slice(0, 4).map((opt) => cleanOptionText(String(opt || '')));
  while (normalized.length < 4) {
    normalized.push(`Pilihan ${normalized.length + 1}`);
  }
  const safeCorrectIdx =
    rawCorrectIndex >= 0 && rawCorrectIndex <= 3 ? rawCorrectIndex : 0;

  const tagged = normalized.map((text, idx) => ({
    text,
    isCorrect: idx === safeCorrectIdx,
  }));

  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }

  const nextCorrectIndex = Math.max(
    0,
    tagged.findIndex((item) => item.isCorrect)
  ) as 0 | 1 | 2 | 3;

  return {
    options: [tagged[0].text, tagged[1].text, tagged[2].text, tagged[3].text],
    correctIndex: nextCorrectIndex,
  };
}

async function generateBatchFromGemini(
  ai: GoogleGenAI,
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  seed: number,
  batchNote: string
): Promise<GeneratedQuestionItem[]> {
  const totalCount = specs.reduce((acc, s) => acc + s.questionCount, 0);

  const subjectBriefs = specs
    .map((spec) => {
      const indicators = spec.kisiKisi
        .map((item, idx) => `   ${idx + 1}. ${item}`)
        .join('\n');
      return `- subjectId: "${spec.subjectId}" (${spec.subjectName}) -> WAJIB tepat ${spec.questionCount} soal.\n  Fokus belajar: ${spec.studyTip}\n  Kisi-kisi materi:\n${indicators}`;
    })
    .join('\n\n');

  const avoidBlock =
    excludePrompts.length > 0
      ? `\nHINDARI membuat soal yang sama atau mirip dengan daftar pertanyaan berikut:\n${excludePrompts
          .slice(0, 30)
          .map((p, i) => `${i + 1}. ${p}`)
          .join('\n')}\n`
      : '';

  const promptText = `Buat tepat ${totalCount} soal pilihan ganda (4 opsi jawaban) untuk siswa Kelas 5 SD (Simulasi Sumatif Akhir Semester / TLA).
${batchNote}

ATURAN WAJIB:
1. Setiap soal HARUS mengacu langsung pada indikator kisi-kisi materi yang diberikan untuk mata pelajaran tersebut, distribusikan secara merata ke seluruh indikator kisi-kisi.
2. Gunakan bahasa yang jelas, ramah siswa kelas 5 SD, faktual, dan hanya memiliki SATU jawaban yang paling benar.
3. Khusus mata pelajaran bahasa_jawa, gunakan konteks Bahasa Jawa kelas 5 SD (unggah-ungguh basa, tembang macapat, aksara Jawa, paribasan, wayang/crita rakyat). Khusus bahasa_inggris, gunakan soal Bahasa Inggris kelas 5 SD.
4. "options" harus berisi tepat 4 string tanpa awalan huruf "A.", "B.", "C.", atau "D.".
5. "correctIndex" adalah angka 0, 1, 2, atau 3 yang menunjuk indeks jawaban benar pada "options".
6. "topic" berisi ringkasan singkat indikator kisi-kisi yang diuji (3-6 kata).
7. "explanation" menjelaskan singkat (1-2 kalimat) alasan jawaban benar.

SPESIFIKASI MATA PELAJARAN & KISI-KISI:
${subjectBriefs}
${avoidBlock}
Kembalikan JSON array berisi tepat ${totalCount} objek soal.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: promptText,
    config: {
      systemInstruction:
        'Kamu adalah guru ahli penyusun soal Sumatif Akhir Semester Kelas 5 SD di Indonesia. Keluarkan hanya JSON array yang valid sesuai schema tanpa teks tambahan.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      seed,
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            subjectId: {
              type: Type.STRING,
              description: 'ID mata pelajaran persis sesuai spesifikasi.',
            },
            topic: {
              type: Type.STRING,
              description: 'Topik atau indikator kisi-kisi singkat (3-6 kata).',
            },
            prompt: {
              type: Type.STRING,
              description: 'Teks pertanyaan pilihan ganda untuk siswa kelas 5 SD.',
            },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Tepat 4 pilihan jawaban tanpa label huruf A/B/C/D.',
            },
            correctIndex: {
              type: Type.INTEGER,
              description: 'Indeks jawaban benar (0, 1, 2, atau 3).',
            },
            explanation: {
              type: Type.STRING,
              description: 'Pembahasan singkat mengapa jawaban tersebut benar.',
            },
          },
          required: [
            'subjectId',
            'topic',
            'prompt',
            'options',
            'correctIndex',
            'explanation',
          ],
        },
      },
    },
  });

  const rawText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawText) as Array<{
    subjectId?: string;
    topic?: string;
    prompt?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Model tidak mengembalikan daftar soal yang valid.');
  }

  const allowedIds = new Set(specs.map((s) => s.subjectId));
  const fallbackSubjectId = specs[0].subjectId;
  const nonce = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  return parsed
    .filter((item) => item && typeof item.prompt === 'string' && item.prompt.trim().length > 5)
    .map((item, idx) => {
      const subId =
        item.subjectId && allowedIds.has(item.subjectId)
          ? item.subjectId
          : fallbackSubjectId;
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

async function generateQuizQuestionsWithGemini(
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  baseSeed: number
): Promise<GeneratedQuestionItem[]> {
  const ai = getGeminiClient();

  // Single subject (40 questions): split into 2 parallel batches of 20 questions each
  if (specs.length === 1 && specs[0].questionCount > 20) {
    const spec = specs[0];
    const firstHalfCount = Math.ceil(spec.questionCount / 2);
    const secondHalfCount = spec.questionCount - firstHalfCount;

    const midIndicator = Math.max(1, Math.ceil(spec.kisiKisi.length / 2));
    const batch1Indicators = spec.kisiKisi.slice(0, midIndicator);
    const batch2Indicators =
      spec.kisiKisi.slice(midIndicator).length > 0
        ? spec.kisiKisi.slice(midIndicator)
        : spec.kisiKisi;

    const [batch1, batch2] = await Promise.all([
      generateBatchFromGemini(
        ai,
        [{ ...spec, kisiKisi: batch1Indicators, questionCount: firstHalfCount }],
        excludePrompts,
        baseSeed,
        `Bagian 1 dari 2: Fokus terutama pada butir kisi-kisi awal (${batch1Indicators.length} indikator).`
      ),
      generateBatchFromGemini(
        ai,
        [{ ...spec, kisiKisi: batch2Indicators, questionCount: secondHalfCount }],
        excludePrompts,
        baseSeed + 7919,
        `Bagian 2 dari 2: Fokus pada variasi soal berbeda dan butir kisi-kisi berikutnya (${batch2Indicators.length} indikator).`
      ),
    ]);

    return [...batch1.slice(0, firstHalfCount), ...batch2.slice(0, secondHalfCount)];
  }

  // Multi-subject (10 subjects): split into 2 parallel batches of 5 subjects each
  if (specs.length > 5) {
    const mid = Math.ceil(specs.length / 2);
    const groupA = specs.slice(0, mid);
    const groupB = specs.slice(mid);

    const [batchA, batchB] = await Promise.all([
      generateBatchFromGemini(
        ai,
        groupA,
        excludePrompts,
        baseSeed,
        'Paket Simulasi Kelompok Mapel A.'
      ),
      generateBatchFromGemini(
        ai,
        groupB,
        excludePrompts,
        baseSeed + 3571,
        'Paket Simulasi Kelompok Mapel B.'
      ),
    ]);

    return [...batchA, ...batchB];
  }

  return generateBatchFromGemini(ai, specs, excludePrompts, baseSeed, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/generate-questions', async (req, res) => {
    try {
      const body = req.body as {
        subjects?: SubjectGenerationSpec[];
        excludePrompts?: string[];
        generationSeed?: number;
      };

      if (!body || !Array.isArray(body.subjects) || body.subjects.length === 0) {
        return res.status(400).json({ error: 'Daftar mata pelajaran & kisi-kisi wajib diisi.' });
      }

      if (body.subjects.length > 10) {
        return res.status(400).json({ error: 'Maksimal 10 mata pelajaran per permintaan.' });
      }

      const sanitizedSpecs: SubjectGenerationSpec[] = [];
      let totalRequested = 0;

      for (const rawSpec of body.subjects) {
        const subjectId = String(rawSpec.subjectId || '').trim();
        if (!VALID_SUBJECT_IDS.has(subjectId)) {
          return res.status(400).json({ error: `Mata pelajaran tidak valid: ${subjectId}` });
        }

        const count = Math.max(1, Math.min(40, Math.round(Number(rawSpec.questionCount) || 2)));
        totalRequested += count;

        const kisiKisi = Array.isArray(rawSpec.kisiKisi)
          ? rawSpec.kisiKisi
              .map((k) => String(k || '').trim().slice(0, 350))
              .filter((k) => k.length >= 2)
              .slice(0, 15)
          : [];

        if (kisiKisi.length === 0) {
          return res.status(400).json({
            error: `Kisi-kisi untuk ${rawSpec.subjectName || subjectId} tidak boleh kosong.`,
          });
        }

        sanitizedSpecs.push({
          subjectId,
          subjectName: String(rawSpec.subjectName || subjectId).trim().slice(0, 60),
          studyTip: String(rawSpec.studyTip || '').trim().slice(0, 350),
          kisiKisi,
          questionCount: count,
        });
      }

      if (totalRequested < 1 || totalRequested > 40) {
        return res.status(400).json({ error: 'Total soal harus antara 1 sampai 40.' });
      }

      const excludePrompts = Array.isArray(body.excludePrompts)
        ? body.excludePrompts
            .map((p) => String(p || '').trim().slice(0, 160))
            .filter(Boolean)
            .slice(0, 40)
        : [];

      const seed =
        typeof body.generationSeed === 'number' && Number.isFinite(body.generationSeed)
          ? Math.abs(Math.round(body.generationSeed)) % 1000000
          : Math.floor(Math.random() * 1000000);

      const questions = await generateQuizQuestionsWithGemini(
        sanitizedSpecs,
        excludePrompts,
        seed
      );

      return res.json({ questions });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Gagal membuat soal dari kisi-kisi.';
      console.error('Question generation error:', error);
      return res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
