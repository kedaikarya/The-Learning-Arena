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
): Record<string, unknown> | undefined {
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

  const visual: Record<string, unknown> = { type };
  const caption = cleanShortText(visualCaptionRaw, 60);
  if (caption) visual.caption = caption;

  const setIf = (key: string, val: unknown) => {
    if (val !== undefined) visual[key] = val;
  };

  switch (type) {
    case 'persegi': {
      setIf('sisi', pick('sisi', 's'));
      return visual.sisi ? visual : undefined;
    }
    case 'persegi_panjang': {
      setIf('panjang', pick('panjang', 'p'));
      setIf('lebar', pick('lebar', 'l'));
      return visual.panjang || visual.lebar ? visual : undefined;
    }
    case 'segitiga': {
      setIf('alas', pick('alas', 'a'));
      setIf('tinggi', pick('tinggi', 't'));
      setIf('sisiMiringKiri', pick('sisi1', 'sisikiri'));
      setIf('sisiMiringKanan', pick('sisi2', 'sisikanan', 'miring'));
      setIf('sudutA', pick('suduta', 'angle1'));
      setIf('sudutB', pick('sudutb', 'angle2'));
      setIf('sudutC', pick('sudutc', 'angle3'));
      const sikuRaw = pick('siku', 'rightangle');
      if (sikuRaw && (sikuRaw.toLowerCase() === 'true' || sikuRaw === '1' || sikuRaw.toLowerCase() === 'ya')) {
        visual.rightAngle = true;
      }
      return visual.alas || visual.tinggi || visual.sudutA || visual.sudutB ? visual : undefined;
    }
    case 'jajar_genjang': {
      setIf('alas', pick('alas', 'a'));
      setIf('tinggi', pick('tinggi', 't'));
      setIf('sisiMiringKanan', pick('miring', 'sisi'));
      return visual.alas || visual.tinggi ? visual : undefined;
    }
    case 'trapesium': {
      setIf('alasAtas', pick('alasatas', 'atas', 'a'));
      setIf('alasBawah', pick('alasbawah', 'bawah', 'b'));
      setIf('tinggi', pick('tinggi', 't'));
      setIf('sisiMiringKiri', pick('sisikiri', 'kiri'));
      setIf('sisiMiringKanan', pick('sisikanan', 'kanan'));
      return visual.alasAtas || visual.alasBawah || visual.tinggi ? visual : undefined;
    }
    case 'layang_layang':
    case 'belah_ketupat': {
      setIf('diagonal1', pick('d1', 'diagonal1'));
      setIf('diagonal2', pick('d2', 'diagonal2'));
      setIf('sisi', pick('sisi', 's'));
      return visual.diagonal1 || visual.diagonal2 || visual.sisi ? visual : undefined;
    }
    case 'kubus': {
      setIf('sisi', pick('sisi', 's', 'rusuk'));
      return visual.sisi ? visual : undefined;
    }
    case 'balok': {
      setIf('panjang', pick('panjang', 'p'));
      setIf('lebar', pick('lebar', 'l'));
      setIf('tinggi', pick('tinggi', 't'));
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
        const cleanDen = Math.round(den);
        visual.denominator = cleanDen;
        visual.numerator = Math.max(0, Math.min(cleanDen, Math.round(num ?? 1)));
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
      setIf('unit', pick('unit', 'satuan'));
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
          .filter((b): b is { label: string; value: number } => b !== null)
          .slice(0, 7);
        if (parsedBars.length >= 2) {
          visual.bars = parsedBars;
          return visual;
        }
      }
      return undefined;
    }
    case 'rute_jarak': {
      setIf('originLabel', pick('asal', 'origin', 'dari'));
      setIf('destLabel', pick('tujuan', 'dest', 'ke'));
      setIf('distanceLabel', pick('jarak', 'distance'));
      setIf('subLabel', pick('info', 'sub', 'skala', 'waktu'));
      return visual.distanceLabel || visual.subLabel ? visual : undefined;
    }
    case 'debit_tabung': {
      setIf('volumeLabel', pick('volume', 'vol'));
      setIf('timeLabel', pick('waktu', 'time'));
      return visual.volumeLabel || visual.timeLabel ? visual : undefined;
    }
    default:
      return undefined;
  }
}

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
        'Kunci API Gemini pada server belum valid atau belum tersedia. Periksa Environment Variable / Settings > Secrets atau gunakan Bank Soal Bawaan.',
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
    throw new Error('Model tidak mengembalikan daftar soal.');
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
          .slice(0, 40)
          .map((p, i) => `${i + 1}. ${p.slice(0, 110)}`)
          .join('\n')}\n`
      : '';

  const includesMath = specs.some((s) => s.subjectId === 'matematika');

  const mathInstruction = includesMath
    ? `\nKHUSUS UNTUK MATA PELAJARAN "matematika" SAJA (mapel selain matematika wajib visualType="none", visualCaption="", visualParams=""):
- Untuk soal matematika bangun datar, bangun ruang, pecahan, jam/sudut, diagram batang/data, jarak/skala/kecepatan, atau volume/debit WAJIB isi 3 field string: "visualType", "visualCaption", "visualParams" agar gambar 100% sesuai soal (jangan bocorkan nilai jawaban).
- Format visualParams (key=value dipisah ";"):
  persegi: sisi=12 cm | persegi_panjang: panjang=15 cm; lebar=8 cm | segitiga: alas=12 cm; tinggi=8 cm; siku=true (atau sudutA=50°; sudutB=60°; sudutC=?) | jajar_genjang: alas=15 cm; tinggi=8 cm | trapesium: alasAtas=10 cm; alasBawah=16 cm; tinggi=6 cm | layang_layang/belah_ketupat: d1=14 cm; d2=10 cm | kubus: sisi=10 cm | balok: panjang=20 cm; lebar=10 cm; tinggi=8 cm | jaring_kubus: "" | pecahan: num=3; den=8; style=lingkaran | jam: hour=3; minute=0 | diagram_batang: unit=Siswa; bars=Nilai 70:4, Nilai 80:9, Nilai 90:5 | rute_jarak: asal=Kota A; tujuan=Kota B; jarak=4 cm; info=Skala 1:250.000 | debit_tabung: volume=60 liter; waktu=3 menit
- Jika soal hitungan murni tanpa visual relevan, isi visualType="none" dan jangan menulis "Perhatikan gambar" pada prompt.`
    : '';

  const itemProperties: Record<string, unknown> = {
    subjectId: { type: Type.STRING },
    topic: { type: Type.STRING },
    prompt: { type: Type.STRING },
    options: { type: Type.ARRAY, items: { type: Type.STRING } },
    correctIndex: { type: Type.INTEGER },
    explanation: { type: Type.STRING },
  };

  const requiredFields = ['subjectId', 'topic', 'prompt', 'options', 'correctIndex', 'explanation'];

  if (includesMath) {
    itemProperties.visualType = { type: Type.STRING };
    itemProperties.visualCaption = { type: Type.STRING };
    itemProperties.visualParams = { type: Type.STRING };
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
        contents: `Buat tepat ${totalCount} soal pilihan ganda (4 opsi) untuk Kelas 5 SD (Simulasi Sumatif Akhir Semester).
${note}
Setiap soal harus mengacu langsung pada indikator kisi-kisi berikut dan tersebar merata:
${subjectBriefs}
${mathInstruction}
${avoidBlock}`,
        config: {
          systemInstruction:
            'Kamu adalah guru ahli penyusun soal Sumatif Akhir Semester Kelas 5 SD. Keluarkan hanya JSON array yang valid sesuai schema.',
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
        item.subjectId && allowedIds.has(item.subjectId) ? item.subjectId : fallbackSubjectId;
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

      const firstItems = await generateBatch(
        ai,
        [{ ...spec, questionCount: half1 }],
        excludePrompts,
        seed,
        `Bagian 1 dari 2: Buat ${half1} soal bervariasi.`
      );
      await sleep(600);
      const combinedExclude = [...firstItems.map((q) => q.prompt), ...excludePrompts].slice(0, 40);
      const secondItems = await generateBatch(
        ai,
        [{ ...spec, questionCount: half2 }],
        combinedExclude,
        seed + 3571,
        `Bagian 2 dari 2: Buat ${half2} soal berbeda.`
      );
      questions = [...firstItems.slice(0, half1), ...secondItems.slice(0, half2)];
    } else if (specs.length > 4 && total > 22) {
      const mid = Math.ceil(specs.length / 2);
      const group1 = specs.slice(0, mid);
      const group2 = specs.slice(mid);

      const part1 = await generateBatch(ai, group1, excludePrompts, seed, 'Kelompok 1');
      await sleep(600);
      const part2 = await generateBatch(ai, group2, excludePrompts, seed + 3571, 'Kelompok 2');
      questions = [...part1, ...part2];
    } else {
      questions = await generateBatch(ai, specs, excludePrompts, seed, '');
    }

    return sendJson(res, 200, { questions });
  } catch (error) {
    const friendly = formatFriendlyGeminiError(error);
    return sendJson(res, friendly.status, {
      error: friendly.message,
      ...(friendly.retryAfterSeconds ? { retryAfterSeconds: friendly.retryAfterSeconds } : {}),
    });
  }
}
