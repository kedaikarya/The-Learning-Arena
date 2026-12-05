import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { QuizAttempt } from '../types';
import { formatDateTime, formatDuration } from '../utils/feedback';

interface ScoreTrendChartProps {
  attempts: QuizAttempt[];
}

interface ChartPoint {
  indexLabel: string;
  shortDate: string;
  score: number;
  nickname: string;
  kelas: string;
  modeLabel: string;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
}

const CustomScoreTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-md">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-bold text-slate-900">
          {data.nickname} · Kelas {data.kelas}
        </span>
        <span className="font-mono-num text-sm font-bold text-[#0284C7]">
          Skor {data.score}
        </span>
      </div>
      <div className="mt-1 text-xs text-slate-600">{data.modeLabel}</div>
      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
        <span className="font-mono-num">
          {data.correctCount}/{data.totalQuestions} benar
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono-num">{formatDuration(data.durationSeconds)}</span>
        <span aria-hidden="true">·</span>
        <span>{formatDateTime(data.completedAt)}</span>
      </div>
    </div>
  );
};

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({ attempts }) => {
  const recent = attempts.slice(-15);

  const chartData: ChartPoint[] = recent.map((item, idx) => ({
    indexLabel: `#${idx + 1}`,
    shortDate: formatShortDate(item.completedAt),
    score: item.score,
    nickname: item.nickname,
    kelas: item.kelas,
    modeLabel: item.modeLabel,
    correctCount: item.correctCount,
    totalQuestions: item.totalQuestions,
    durationSeconds: item.durationSeconds,
    completedAt: item.completedAt,
  }));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#0284C7]" />
          <h3 className="text-sm font-bold text-slate-900">
            Grafik Perkembangan Skor ({chartData.length} Percobaan Terakhir)
          </h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>Garis putus-putus: Target 75</span>
          <span aria-hidden="true">·</span>
          <span>Skala 0 – 100</span>
        </div>
      </div>

      <div className="h-64 w-full" role="img" aria-label="Grafik tren perkembangan skor siswa">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
            <defs>
              <linearGradient id="tlaScoreGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284C7" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
            <XAxis
              dataKey="indexLabel"
              tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={{ stroke: '#E2E8F0' }}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomScoreTooltip />} />
            <ReferenceLine
              y={75}
              stroke="#059669"
              strokeDasharray="5 5"
              strokeWidth={1.5}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke="#0284C7"
              strokeWidth={2.5}
              fill="url(#tlaScoreGradient)"
              activeDot={{ r: 6, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 2 }}
              dot={{ r: 4, fill: '#FFFFFF', stroke: '#0284C7', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
