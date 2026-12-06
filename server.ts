import express from 'express';
import http from 'http';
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

interface MathVisualBarItem {
  label: string;
  value: number;
}

interface MathVisualPayload {
  type:
    | 'persegi'
    | 'persegi_panjang'
    | 'segitiga'
    | 'jajar_genjang'
    | 'trapesium'
    | 'layang_layang'
    | 'belah_ketupat'
    | 'kubus'
    | 'balok'
    | 'jaring_kubus'
    | 'pecahan'
    | 'jam'
    | 'diagram_batang'
    | 'rute_jarak'
    | 'debit_tabung';
  caption?: string;
  sisi?: string;
  panjang?: string;
  lebar?: string;
  alas?: string;
  alasAtas?: string;
  alasBawah?: string;
  sisiMiringKiri?: string;
  sisiMiringKanan?: string;
  tinggi?: string;
  diagonal1?: string;
  diagonal2?: string;
  sudutA?: string;
  sudutB?: string;
  sudutC?: string;
  rightAngle?: boolean;
  numerator?: number;
  denominator?: number;
  fractionStyle?: 'lingkaran' | 'batang';
  hour?: number;
  minute?: number;
  endHour?: number;
  endMinute?: number;
  bars?: MathVisualBarItem[];
  unit?: string;
  originLabel?: string;
  destLabel?: string;
  distanceLabel?: string;
  subLabel?: string;
  volumeLabel?: string;
  timeLabel?: string;
}

interface GeneratedQuestionItem {
  id: string;
  subjectId: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  mathVisual?: MathVisualPayload;
}

const VALID_MATH_VISUAL_TYPES = new Set([
  'persegi',
  'persegi_panjang',
  'segitiga',
  'jajar_genjang',
  'trapesium',
  'layang_layang',
  'belah_ketupat',
  'kubus',
  'balok',
  'jaring_kubus',
  'pecahan',
  'jam',
  'diagram_batang',
  'rute_jarak',
  'debit_tabung',
]);

function cleanShortText(val: unknown, maxLen = 44): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseCompactMathVisual(
  visualTypeRaw: unknown,
  visualCaptionRaw: unknown,
  visualParamsRaw: unknown,
  subjectId: string
): MathVisualPayload | undefined {
  if (subjectId !== 'matematika') return undefined;

  const type = typeof visualTypeRaw === 'string' ? visualTypeRaw.trim().toLowerCase() : '';
  if (!type || type === 'none' || !VALID_MATH_VISUAL_TYPES.has(type)) {
    return undefined;
  }

  const kv = new Map<string, string>();
  if (typeof visualParamsRaw === 'string') {
    for (const part of visualParamsRaw.split(';')) {
      const eqIdx = part.indexOf('=');
      if (eqIdx > 0) {
        const key = part.slice(0, eqIdx).trim().toLowerCase();
        const val = part.slice(eqIdx + 1).trim();
        if (key && val) kv.set(key, val);
      }
    }
  }

  const pick = (...keys: string[]): string | undefined => {
    for (const k of keys) {
      const v = kv.get(k);
      if (v) return cleanShortText(v, 44);
    }
    return undefined;
  };

  const pickNum = (...keys: string[]): number | undefined => {
    const raw = pick(...keys);
    if (!raw) return undefined;
    const n = Number(raw.replace(',', '.'));
    return Number.isFinite(n) ? n : undefined;
  };

  const visual: MathVisualPayload = {
    type: type as MathVisualPayload['type'],
    caption: cleanShortText(visualCaptionRaw, 60),
  };

  switch (visual.type) {
    case 'persegi': {
      visual.sisi = pick('sisi', 's');
      return visual.sisi ? visual : undefined;
    }
    case 'persegi_panjang': {
      visual.panjang = pick('panjang', 'p');
      visual.lebar = pick('lebar', 'l');
      return visual.panjang || visual.lebar ? visual : undefined;
    }
    case 'segitiga': {
      visual.alas = pick('alas', 'a');
      visual.tinggi = pick('tinggi', 't');
      visual.sisiMiringKiri = pick('sisi1', 'sisikiri');
      visual.sisiMiringKanan = pick('sisi2', 'sisikanan', 'miring');
      visual.sudutA = pick('suduta', 'angle1');
      visual.sudutB = pick('sudutb', 'angle2');
      visual.sudutC = pick('sudutc', 'angle3');
      const sikuRaw = pick('siku', 'rightangle');
      if (sikuRaw && (sikuRaw.toLowerCase() === 'true' || sikuRaw === '1' || sikuRaw.toLowerCase() === 'ya')) {
        visual.rightAngle = true;
      }
      return visual.alas || visual.tinggi || visual.sudutA || visual.sudutB
        ? visual
        : undefined;
    }
    case 'jajar_genjang': {
      visual.alas = pick('alas', 'a');
      visual.tinggi = pick('tinggi', 't');
      visual.sisiMiringKanan = pick('miring', 'sisi');
      return visual.alas || visual.tinggi ? visual : undefined;
    }
    case 'trapesium': {
      visual.alasAtas = pick('alasatas', 'atas', 'a');
      visual.alasBawah = pick('alasbawah', 'bawah', 'b');
      visual.tinggi = pick('tinggi', 't');
      visual.sisiMiringKiri = pick('sisikiri', 'kiri');
      visual.sisiMiringKanan = pick('sisikanan', 'kanan');
      return visual.alasAtas || visual.alasBawah || visual.tinggi ? visual : undefined;
    }
    case 'layang_layang':
    case 'belah_ketupat': {
      visual.diagonal1 = pick('d1', 'diagonal1');
      visual.diagonal2 = pick('d2', 'diagonal2');
      visual.sisi = pick('sisi', 's');
      return visual.diagonal1 || visual.diagonal2 || visual.sisi ? visual : undefined;
    }
    case 'kubus': {
      visual.sisi = pick('sisi', 's', 'rusuk');
      return visual.sisi ? visual : undefined;
    }
    case 'balok': {
      visual.panjang = pick('panjang', 'p');
      visual.lebar = pick('lebar', 'l');
      visual.tinggi = pick('tinggi', 't');
      return visual.panjang || visual.lebar || visual.tinggi ? visual : undefined;
    }
    case 'jaring_kubus': {
      return visual;
    }
    case 'pecahan': {
      const den = pickNum('den', 'denominator', 'penyebut');
      const num = pickNum('num', 'numerator', 'pembilang');
      const style = pick('style', 'fractionstyle')?.toLowerCase();
      if (den !== undefined && den >= 2 && den <= 16) {
        visual.denominator = Math.round(den);
        visual.numerator = Math.max(
          0,
          Math.min(visual.denominator, Math.round(num ?? 1))
        );
        visual.fractionStyle = style === 'batang' ? 'batang' : 'lingkaran';
        return visual;
      }
      return undefined;
    }
    case 'jam': {
      const h = pickNum('hour', 'jam', 'mulaijam');
      const m = pickNum('minute', 'menit', 'mulaimenit');
      if (h !== undefined) {
        visual.hour = ((Math.round(h) - 1 + 12) % 12) + 1;
        visual.minute = Math.max(0, Math.min(59, Math.round(m ?? 0)));
        const h2 = pickNum('endhour', 'selesaijam');
        const m2 = pickNum('endminute', 'selesaimenit');
        if (h2 !== undefined) {
          visual.endHour = ((Math.round(h2) - 1 + 12) % 12) + 1;
          visual.endMinute = Math.max(0, Math.min(59, Math.round(m2 ?? 0)));
        }
        return visual;
      }
      return undefined;
    }
    case 'diagram_batang': {
      visual.unit = pick('unit', 'satuan');
      const barsRaw = kv.get('bars') || kv.get('data');
      if (barsRaw) {
        const parsedBars = barsRaw
          .split(',')
          .map((entry) => {
            const colon = entry.lastIndexOf(':');
            if (colon <= 0) return null;
            const label = entry.slice(0, colon).trim().slice(0, 16);
            const value = Number(entry.slice(colon + 1).trim().replace(',', '.'));
            if (!label || !Number.isFinite(value) || value < 0) return null;
            return { label, value };
          })
          .filter((b): b is MathVisualBarItem => b !== null)
          .slice(0, 7);
        if (parsedBars.length >= 2) {
          visual.bars = parsedBars;
          return visual;
        }
      }
      return undefined;
    }
    case 'rute_jarak': {
      visual.originLabel = pick('asal', 'origin', 'dari');
      visual.destLabel = pick('tujuan', 'dest', 'ke');
      visual.distanceLabel = pick('jarak', 'distance');
      visual.subLabel = pick('info', 'sub', 'skala', 'waktu');
      return visual.distanceLabel || visual.subLabel ? visual : undefined;
    }
    case 'debit_tabung': {
      visual.volumeLabel = pick('volume', 'vol');
      visual.timeLabel = pick('waktu', 'time');
      return visual.volumeLabel || visual.timeLabel ? visual : undefined;
    }
    default:
      return undefined;
  }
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

const modelCooldownUntil = new Map<string, number>();

function extractRetryAfterSeconds(error: unknown): number | undefined {
  const text = getErrorText(error);
  const retryInMatch = text.match(/retry\s+in\s+(\d+(?:\.\d+)?)s/i);
  if (retryInMatch) {
    return Math.max(1, Math.ceil(Number(retryInMatch[1])));
  }
  const retryDelayMatch = text.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retryDelayMatch) {
    return Math.max(1, Math.ceil(Number(retryDelayMatch[1])));
  }
  return undefined;
}

function isRateLimitError(error: unknown): boolean {
  const lower = getErrorText(error).toLowerCase();
  return lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota exceeded');
}

function isTransientGeminiError(error: unknown): boolean {
  const text = getErrorText(error).toLowerCase();
  return (
    text.includes('503') ||
    text.includes('502') ||
    text.includes('504') ||
    text.includes('429') ||
    text.includes('unavailable') ||
    text.includes('high demand') ||
    text.includes('resource_exhausted') ||
    text.includes('quota exceeded') ||
    text.includes('overloaded') ||
    text.includes('econnreset') ||
    text.includes('etimedout') ||
    text.includes('timeout') ||
    text.includes('aborted') ||
    text.includes('fetch failed')
  );
}

function formatFriendlyGeminiError(error: unknown): {
  status: number;
  message: string;
  retryAfterSeconds?: number;
} {
  const lower = getErrorText(error).toLowerCase();
  const retryAfterSeconds = extractRetryAfterSeconds(error);

  if (isRateLimitError(error)) {
    const waitHint = retryAfterSeconds
      ? ` Silakan tunggu sekitar ${retryAfterSeconds} detik lalu klik "Coba Generate Ulang", atau langsung gunakan Bank Soal Bawaan.`
      : ' Tunggu sekitar 20-30 detik lalu klik "Coba Generate Ulang", atau langsung gunakan Bank Soal Bawaan.';
    return {
      status: 429,
      retryAfterSeconds,
      message: `Batas permintaan AI per menit sedang penuh sementara.${waitHint}`,
    };
  }
  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('timeout') ||
    lower.includes('aborted')
  ) {
    return {
      status: 503,
      message:
        'Server AI pembuat soal sedang mengalami lonjakan trafik sementara. Silakan klik "Coba Generate Ulang" dalam beberapa detik atau gunakan Bank Soal Bawaan.',
    };
  }
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('gemini_api_key')
  ) {
    return {
      status: 500,
      message:
        'Kunci API Gemini pada server belum valid atau belum tersedia di Settings > Secrets. Anda tetap bisa menggunakan Bank Soal Bawaan.',
    };
  }
  return {
    status: 500,
    message: 'Gagal menyusun soal baru dari kisi-kisi. Silakan coba ulang atau gunakan Bank Soal Bawaan.',
  };
}

function parseModelJsonArray(rawText: string): Array<{
  subjectId?: string;
  topic?: string;
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  visualType?: string;
  visualCaption?: string;
  visualParams?: string;
}> {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  const firstBracket = cleaned.indexOf('[');
  const lastBracket = cleaned.lastIndexOf(']');
  if (firstBracket > 0 && lastBracket > firstBracket) {
    cleaned = cleaned.slice(firstBracket, lastBracket + 1);
  }
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Model tidak mengembalikan daftar soal yang valid.');
  }
  return parsed;
}

const MODEL_ATTEMPTS: Array<{
  model: string;
  thinkingLevel: ThinkingLevel;
  delayMs: number;
  timeoutMs: number;
}> = [
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 0, timeoutMs: 26000 },
  { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 800, timeoutMs: 24000 },
];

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
          .slice(0, 40)
          .map((p, i) => `${i + 1}. ${p.slice(0, 110)}`)
          .join('\n')}\n`
      : '';

  const includesMath = specs.some((s) => s.subjectId === 'matematika');

  const mathVisualInstruction = includesMath
    ? `
8. KHUSUS MATA PELAJARAN "matematika" SAJA (untuk mata pelajaran lain, isi visualType="none", visualCaption="", visualParams=""):
   - Setiap soal matematika yang membahas bangun datar, bangun ruang, pecahan, jam/sudut, diagram batang/data, jarak/skala/kecepatan, atau volume/debit WAJIB menghasilkan gambar melalui 3 field string: "visualType", "visualCaption", dan "visualParams".
   - Pastikan seluruh angka pada "visualParams" 100% SAMA PERSIS dengan soal, namun JANGAN bocorkan nilai yang sedang ditanyakan (gunakan "?" bila perlu).
   - Format "visualType" dan "visualParams" (pasangan key=value dipisah titik koma ";"):
     * persegi -> "sisi=12 cm"
     * persegi_panjang -> "panjang=15 cm; lebar=8 cm"
     * segitiga -> "alas=12 cm; tinggi=8 cm; siku=true" (atau sudut: "sudutA=50°; sudutB=60°; sudutC=?")
     * jajar_genjang -> "alas=15 cm; tinggi=8 cm"
     * trapesium -> "alasAtas=10 cm; alasBawah=16 cm; tinggi=6 cm"
     * layang_layang atau belah_ketupat -> "d1=14 cm; d2=10 cm"
     * kubus -> "sisi=10 cm"
     * balok -> "panjang=20 cm; lebar=10 cm; tinggi=8 cm"
     * jaring_kubus -> ""
     * pecahan -> "num=3; den=8; style=lingkaran" (atau style=batang)
     * jam -> "hour=3; minute=0" (atau tambah "endHour=8; endMinute=45")
     * diagram_batang -> "unit=Siswa; bars=Nilai 70:4, Nilai 80:9, Nilai 90:5"
     * rute_jarak -> "asal=Kota A; tujuan=Kota B; jarak=4 cm; info=Skala 1:250.000"
     * debit_tabung -> "volume=60 liter; waktu=3 menit"
   - Jika soal matematika berupa hitungan murni yang tidak cocok memakai gambar (misalnya bilangan prima atau pembulatan), isi visualType="none", visualCaption="", visualParams="" dan JANGAN menulis "Perhatikan gambar" di teks prompt.`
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
7. "explanation" menjelaskan singkat (1-2 kalimat) alasan jawaban benar.${mathVisualInstruction}

SPESIFIKASI MATA PELAJARAN & KISI-KISI:
${subjectBriefs}
${avoidBlock}
Kembalikan JSON array berisi tepat ${totalCount} objek soal.`;

  const itemProperties: Record<string, unknown> = {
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
  };

  const requiredFields = [
    'subjectId',
    'topic',
    'prompt',
    'options',
    'correctIndex',
    'explanation',
  ];

  if (includesMath) {
    itemProperties.visualType = {
      type: Type.STRING,
      description:
        'Khusus subjectId "matematika": none, persegi, persegi_panjang, segitiga, jajar_genjang, trapesium, layang_layang, belah_ketupat, kubus, balok, jaring_kubus, pecahan, jam, diagram_batang, rute_jarak, atau debit_tabung. Mapel lain wajib "none".',
    };
    itemProperties.visualCaption = {
      type: Type.STRING,
      description: 'Judul singkat gambar matematika (kosongkan "" jika visualType none).',
    };
    itemProperties.visualParams = {
      type: Type.STRING,
      description:
        'Parameter gambar format key=value dipisah ";" sesuai tipe visual (kosongkan "" jika none).',
    };
    requiredFields.push('visualType', 'visualCaption', 'visualParams');
  }

  let lastError: unknown;
  let parsed: Array<{
    subjectId?: string;
    topic?: string;
    prompt?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string;
    visualType?: string;
    visualCaption?: string;
    visualParams?: string;
  }> | null = null;

  const now = Date.now();
  const orderedAttempts = [
    ...MODEL_ATTEMPTS.filter((a) => (modelCooldownUntil.get(a.model) ?? 0) <= now),
    ...MODEL_ATTEMPTS.filter((a) => (modelCooldownUntil.get(a.model) ?? 0) > now),
  ];

  for (let attemptIdx = 0; attemptIdx < orderedAttempts.length; attemptIdx++) {
    const attempt = orderedAttempts[attemptIdx];
    const cooldownEnds = modelCooldownUntil.get(attempt.model) ?? 0;
    const remainingCooldown = cooldownEnds - Date.now();

    if (remainingCooldown > 8000 && orderedAttempts.some((a) => (modelCooldownUntil.get(a.model) ?? 0) <= Date.now())) {
      continue;
    }
    if (remainingCooldown > 0 && remainingCooldown <= 8000) {
      await sleep(remainingCooldown + 250);
    } else if (attemptIdx > 0 && attempt.delayMs > 0) {
      await sleep(attempt.delayMs + Math.floor(Math.random() * 250));
    }

    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: promptText,
        config: {
          systemInstruction:
            'Kamu adalah guru ahli penyusun soal Sumatif Akhir Semester Kelas 5 SD di Indonesia. Keluarkan hanya JSON array yang valid sesuai schema tanpa teks tambahan.',
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
          seed: seed + attemptIdx * 17,
          abortSignal: AbortSignal.timeout(attempt.timeoutMs),
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: itemProperties,
              required: requiredFields,
            },
          },
        },
      });
      parsed = parseModelJsonArray(response.text ?? '[]');
      modelCooldownUntil.delete(attempt.model);
      break;
    } catch (err) {
      lastError = err;
      if (isRateLimitError(err)) {
        const retrySecs = extractRetryAfterSeconds(err) ?? 20;
        modelCooldownUntil.set(attempt.model, Date.now() + retrySecs * 1000);
      }
      const isJsonIssue = err instanceof SyntaxError;
      if (!isTransientGeminiError(err) && !isJsonIssue) {
        throw err;
      }
    }
  }

  if (!parsed) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Gagal menghasilkan soal dari layanan AI.');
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
      const mathVisual = parseCompactMathVisual(
        item.visualType,
        item.visualCaption,
        item.visualParams,
        subId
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
        ...(mathVisual ? { mathVisual } : {}),
      };
    });
}

async function generateQuizQuestionsWithGemini(
  specs: SubjectGenerationSpec[],
  excludePrompts: string[],
  baseSeed: number
): Promise<GeneratedQuestionItem[]> {
  const ai = getGeminiClient();
  const totalCount = specs.reduce((acc, s) => acc + s.questionCount, 0);

  // Single subject >20 questions (fallback if called directly with 21-40): split sequentially into 2 batches
  if (specs.length === 1 && specs[0].questionCount > 20) {
    const spec = specs[0];
    const half1 = Math.ceil(spec.questionCount / 2);
    const half2 = spec.questionCount - half1;

    const firstItems = await generateBatchFromGemini(
      ai,
      [{ ...spec, questionCount: half1 }],
      excludePrompts,
      baseSeed,
      `Bagian 1 dari 2: Buat ${half1} soal bervariasi fokus pada indikator kisi-kisi.`
    );
    await sleep(600);
    const combinedExclude = [
      ...firstItems.map((q) => q.prompt),
      ...excludePrompts,
    ].slice(0, 40);
    const secondItems = await generateBatchFromGemini(
      ai,
      [{ ...spec, questionCount: half2 }],
      combinedExclude,
      baseSeed + 3571,
      `Bagian 2 dari 2: Buat ${half2} soal berbeda dari bagian sebelumnya.`
    );

    return [...firstItems.slice(0, half1), ...secondItems.slice(0, half2)];
  }

  // Multi-subject simulation (>22 questions, e.g. simulasi_30): split sequentially into 2 batches to conserve RPM quota
  if (specs.length > 4 && totalCount > 22) {
    const mid = Math.ceil(specs.length / 2);
    const group1 = specs.slice(0, mid);
    const group2 = specs.slice(mid);

    const part1 = await generateBatchFromGemini(
      ai,
      group1,
      excludePrompts,
      baseSeed,
      'Paket Simulasi Kelompok Mapel 1.'
    );
    await sleep(600);
    const part2 = await generateBatchFromGemini(
      ai,
      group2,
      excludePrompts,
      baseSeed + 3571,
      'Paket Simulasi Kelompok Mapel 2.'
    );

    return [...part1, ...part2];
  }

  // Up to 20-22 questions (including simulasi_20 and half of per_mapel): single Gemini call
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
      const friendly = formatFriendlyGeminiError(error);
      console.error('Question generation error:', error);
      return res.status(friendly.status).json({
        error: friendly.message,
        ...(friendly.retryAfterSeconds ? { retryAfterSeconds: friendly.retryAfterSeconds } : {}),
      });
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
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
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
