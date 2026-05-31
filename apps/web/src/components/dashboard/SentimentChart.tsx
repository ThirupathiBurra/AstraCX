'use client';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

interface SentimentDataPoint {
  date: string;
  sentiment: number;
  sessions: number;
}

interface SentimentChartProps {
  data: SentimentDataPoint[];
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  const color = val > 0.2 ? '#10b981' : val < -0.2 ? '#ef4444' : '#f59e0b';
  const label2 = val > 0.2 ? 'Positive' : val < -0.2 ? 'Negative' : 'Neutral';
  return (
    <div className="bg-[#1a1a30] border border-white/10 rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="text-white/50 mb-1">{label}</p>
      <p className="font-semibold" style={{ color }}>{label2} ({val.toFixed(2)})</p>
    </div>
  );
}

export function SentimentChart({ data }: SentimentChartProps) {
  if (!data.length) {
    return (
      <div className="h-48 flex items-center justify-center text-white/25 text-sm">
        No data yet — complete a session to see trends
      </div>
    );
  }

  const formatted = data.map(d => ({
    ...d,
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={formatted} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }} axisLine={false} tickLine={false} />
        <YAxis domain={[-1, 1]} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.35)' }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="sentiment"
          stroke="#6366f1"
          strokeWidth={2}
          fill="url(#sentimentGrad)"
          dot={{ r: 3, fill: '#6366f1', strokeWidth: 0 }}
          activeDot={{ r: 5, fill: '#a855f7' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
