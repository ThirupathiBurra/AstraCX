'use client';

interface TopicData {
  topic: string;
  count: number;
}

const TOPIC_COLORS = [
  { bg: 'rgba(99,102,241,0.18)', border: 'rgba(99,102,241,0.35)', text: '#818cf8' },
  { bg: 'rgba(168,85,247,0.18)', border: 'rgba(168,85,247,0.35)', text: '#c084fc' },
  { bg: 'rgba(16,185,129,0.18)', border: 'rgba(16,185,129,0.35)', text: '#34d399' },
  { bg: 'rgba(245,158,11,0.18)', border: 'rgba(245,158,11,0.35)', text: '#fbbf24' },
  { bg: 'rgba(6,182,212,0.18)', border: 'rgba(6,182,212,0.35)', text: '#22d3ee' },
  { bg: 'rgba(239,68,68,0.18)', border: 'rgba(239,68,68,0.35)', text: '#f87171' },
];

export function TopicHeatmap({ topics }: { topics: TopicData[] }) {
  if (!topics.length) {
    return (
      <div className="h-48 flex items-center justify-center text-white/25 text-xs text-center px-4">
        No topics yet — complete a session to see clusters
      </div>
    );
  }

  const max = Math.max(...topics.map(t => t.count), 1);

  return (
    <div className="flex flex-col gap-2">
      {topics.slice(0, 8).map((topic, i) => {
        const colorSet = TOPIC_COLORS[i % TOPIC_COLORS.length];
        const pct = (topic.count / max) * 100;
        const label = topic.topic.replace(/_/g, ' ');
        return (
          <div key={topic.topic} className="flex items-center gap-3">
            <span
              className="text-[10px] font-medium px-2 py-0.5 rounded-full capitalize whitespace-nowrap"
              style={{ background: colorSet.bg, color: colorSet.text, border: `1px solid ${colorSet.border}` }}
            >
              {label}
            </span>
            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%`, background: colorSet.text }}
              />
            </div>
            <span className="text-white/30 text-[10px] w-4 text-right">{topic.count}</span>
          </div>
        );
      })}
    </div>
  );
}
