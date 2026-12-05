import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'attempts.json');

interface SubjectBreakdownRecord {
  subjectId: string;
  subjectName: string;
  correct: number;
  total: number;
  percentage: number;
}

interface QuizAttemptRecord {
  id: string;
  nickname: string;
  absen: string;
  kelas: string;
  mode: string;
  modeLabel: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
  subjectBreakdown: SubjectBreakdownRecord[];
}

function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

function readAttempts(): QuizAttemptRecord[] {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAttempts(attempts: QuizAttemptRecord[]): void {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(attempts, null, 2), 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Top 10 leaderboard sorted by highest score, then fastest completion, then newest
  app.get('/api/leaderboard', (_req, res) => {
    const attempts = readAttempts();
    const sorted = [...attempts].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds;
      return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
    });
    res.json({ leaderboard: sorted.slice(0, 10) });
  });

  // All attempts for quiz history
  app.get('/api/attempts', (req, res) => {
    const attempts = readAttempts();
    const nicknameFilter = typeof req.query.nickname === 'string' ? req.query.nickname.trim().toLowerCase() : '';
    const kelasFilter = typeof req.query.kelas === 'string' ? req.query.kelas.trim().toLowerCase() : '';

    let filtered = [...attempts];
    if (nicknameFilter) {
      filtered = filtered.filter((item) => item.nickname.toLowerCase().includes(nicknameFilter));
    }
    if (kelasFilter && kelasFilter !== 'semua') {
      filtered = filtered.filter((item) => item.kelas.toLowerCase() === kelasFilter);
    }

    filtered.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
    res.json({ attempts: filtered });
  });

  // Save a completed quiz attempt
  app.post('/api/attempts', (req, res) => {
    const body = req.body;
    if (
      !body ||
      typeof body.nickname !== 'string' ||
      !body.nickname.trim() ||
      typeof body.absen !== 'string' ||
      !body.absen.trim() ||
      typeof body.kelas !== 'string' ||
      !body.kelas.trim() ||
      typeof body.score !== 'number'
    ) {
      res.status(400).json({ error: 'Data identitas dan skor siswa wajib diisi dengan benar.' });
      return;
    }

    const record: QuizAttemptRecord = {
      id: typeof body.id === 'string' && body.id ? body.id : `tla-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nickname: body.nickname.trim().slice(0, 40),
      absen: body.absen.trim().slice(0, 10),
      kelas: body.kelas.trim().slice(0, 20),
      mode: typeof body.mode === 'string' ? body.mode : 'simulasi_20',
      modeLabel: typeof body.modeLabel === 'string' ? body.modeLabel : 'Simulasi Lengkap (10 Mapel)',
      score: Math.max(0, Math.min(100, Math.round(body.score))),
      correctCount: Math.max(0, Number(body.correctCount) || 0),
      totalQuestions: Math.max(1, Number(body.totalQuestions) || 1),
      durationSeconds: Math.max(1, Number(body.durationSeconds) || 1),
      completedAt: typeof body.completedAt === 'string' ? body.completedAt : new Date().toISOString(),
      subjectBreakdown: Array.isArray(body.subjectBreakdown) ? body.subjectBreakdown : [],
    };

    const attempts = readAttempts();
    attempts.push(record);
    // Keep up to 500 recent records on disk
    const trimmed = attempts.slice(-500);
    writeAttempts(trimmed);

    res.status(201).json({ attempt: record });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Learning Arena server running at http://localhost:${PORT}`);
  });
}

startServer();
