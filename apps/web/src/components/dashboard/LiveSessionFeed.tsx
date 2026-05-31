'use client';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { PhoneCall, PhoneOff, AlertTriangle, Clock } from 'lucide-react';
import Link from 'next/link';

interface Session {
  id: string;
  status: 'active' | 'completed' | 'escalated';
  startedAt: { seconds: number };
  duration?: number;
  sentiment: string;
  sentimentScore: number;
  topics: string[];
  toolsUsed: string[];
  escalated: boolean;
  summary?: string;
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'active') return <span className="badge-active"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live</span>;
  if (status === 'escalated') return <span className="badge-active badge-escalated"><AlertTriangle className="w-3 h-3" />Escalated</span>;
  return <span className="badge-active badge-completed"><PhoneOff className="w-3 h-3" />Done</span>;
}

function SentimentDot({ score }: { score: number }) {
  const color = score > 0.2 ? '#10b981' : score < -0.2 ? '#ef4444' : '#f59e0b';
  const label = score > 0.2 ? '😊' : score < -0.2 ? '😤' : '😐';
  return <span title={`Sentiment: ${score.toFixed(2)}`} style={{ color }} className="text-base">{label}</span>;
}

interface LiveSessionFeedProps {
  businessId: string;
}

export function LiveSessionFeed({ businessId }: LiveSessionFeedProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(firestore, 'sessions'),
      where('businessId', '==', businessId),
      orderBy('startedAt', 'desc'),
      limit(10)
    );

    const unsub = onSnapshot(q, snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Session[];
      setSessions(data);
      setLoading(false);
    });

    return unsub;
  }, [businessId]);

  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-14 skeleton rounded-xl" />
        ))}
      </div>
    );
  }

  if (!sessions.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <PhoneCall className="w-8 h-8 text-white/15 mb-3" />
        <p className="text-white/30 text-sm">No sessions yet</p>
        <p className="text-white/20 text-xs mt-1">Start a conversation from the demo page</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {sessions.map(session => {
        const startTime = session.startedAt?.seconds
          ? new Date(session.startedAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : '—';

        return (
          <Link
            key={session.id}
            href={`/dashboard/sessions/${session.id}`}
            className="flex items-center gap-4 px-4 py-3 rounded-xl bg-white/2 border border-white/5 hover:bg-white/4 hover:border-indigo-500/25 transition-all group"
          >
            {/* Status */}
            <StatusBadge status={session.status} />

            {/* Session ID */}
            <span className="text-white/35 text-xs font-mono hidden sm:block">
              #{session.id.slice(0, 8)}
            </span>

            {/* Topics */}
            <div className="flex-1 flex flex-wrap gap-1 min-w-0">
              {session.topics?.slice(0, 3).map(topic => (
                <span key={topic} className="text-[10px] text-white/35 bg-white/5 px-2 py-0.5 rounded-full capitalize">
                  {topic.replace(/_/g, ' ')}
                </span>
              ))}
            </div>

            {/* Tools used */}
            {session.toolsUsed?.length > 0 && (
              <span className="text-[10px] text-white/25 hidden md:block">
                {session.toolsUsed.length} tool{session.toolsUsed.length > 1 ? 's' : ''}
              </span>
            )}

            {/* Sentiment */}
            <SentimentDot score={session.sentimentScore || 0} />

            {/* Duration */}
            {session.duration && (
              <div className="flex items-center gap-1 text-white/30 text-xs">
                <Clock className="w-3 h-3" />
                {session.duration}s
              </div>
            )}

            {/* Time */}
            <span className="text-white/25 text-xs">{startTime}</span>
          </Link>
        );
      })}
    </div>
  );
}
