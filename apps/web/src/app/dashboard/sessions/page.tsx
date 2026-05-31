'use client';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { PhoneCall, PhoneOff, AlertTriangle, Clock, Filter } from 'lucide-react';
import Link from 'next/link';

const DEMO_BUSINESS_ID = process.env.NEXT_PUBLIC_DEMO_BUSINESS_ID || 'demo-shopbot';

type FilterStatus = 'all' | 'active' | 'completed' | 'escalated';

interface Session {
  id: string;
  status: string;
  startedAt: { seconds: number };
  duration?: number;
  sentiment: string;
  sentimentScore: number;
  topics: string[];
  toolsUsed: string[];
  escalated: boolean;
  summary?: string;
}

const STATUS_FILTERS: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Live' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'completed', label: 'Completed' },
];

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let q = query(
      collection(firestore, 'sessions'),
      where('businessId', '==', DEMO_BUSINESS_ID),
      orderBy('startedAt', 'desc'),
      limit(50)
    );

    if (filter !== 'all') {
      q = query(
        collection(firestore, 'sessions'),
        where('businessId', '==', DEMO_BUSINESS_ID),
        where('status', '==', filter),
        orderBy('startedAt', 'desc'),
        limit(50)
      );
    }

    const unsub = onSnapshot(q, snap => {
      setSessions(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Session[]);
      setLoading(false);
    });
    return unsub;
  }, [filter]);

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in-up">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-white">Sessions</h1>
          <p className="text-white/40 text-sm mt-0.5">{sessions.length} session{sessions.length !== 1 ? 's' : ''} found</p>
        </div>

        {/* Filter pills */}
        <div className="flex items-center gap-1.5 bg-white/4 border border-white/8 rounded-xl p-1">
          <Filter className="w-3.5 h-3.5 text-white/30 ml-1.5" />
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`text-xs px-3 py-1.5 rounded-lg transition-all ${
                filter === f.value
                  ? 'bg-indigo-500/30 text-indigo-300 border border-indigo-500/40'
                  : 'text-white/45 hover:text-white hover:bg-white/5'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {[...Array(6)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
        </div>
      ) : sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <PhoneCall className="w-10 h-10 text-white/15 mb-4" />
          <p className="text-white/35 text-sm">No sessions found</p>
          <Link href="/demo" className="mt-4 btn-ghost text-xs py-1.5 px-4">Start a demo session</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {sessions.map(session => {
            const startTime = session.startedAt?.seconds
              ? new Date(session.startedAt.seconds * 1000).toLocaleString()
              : '—';
            const sentimentColor = session.sentimentScore > 0.2 ? '#10b981' : session.sentimentScore < -0.2 ? '#ef4444' : '#f59e0b';
            const sentimentLabel = session.sentimentScore > 0.2 ? 'Positive' : session.sentimentScore < -0.2 ? 'Negative' : 'Neutral';

            return (
              <Link
                key={session.id}
                href={`/dashboard/sessions/${session.id}`}
                className="glass rounded-xl p-4 hover:border-indigo-500/30 hover:bg-indigo-500/3 transition-all"
              >
                <div className="flex items-start gap-4">
                  {/* Status icon */}
                  <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    session.status === 'active' ? 'bg-emerald-500/15 text-emerald-400' :
                    session.status === 'escalated' ? 'bg-red-500/15 text-red-400' :
                    'bg-indigo-500/15 text-indigo-400'
                  }`}>
                    {session.status === 'active' ? <PhoneCall className="w-4 h-4" /> :
                     session.status === 'escalated' ? <AlertTriangle className="w-4 h-4" /> :
                     <PhoneOff className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Row 1 */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-white/80 text-sm font-medium font-mono">#{session.id.slice(0, 12)}</span>
                      <span className="text-white/30 text-xs">·</span>
                      <span className="text-white/35 text-xs">{startTime}</span>
                      {session.duration && (
                        <span className="flex items-center gap-1 text-white/30 text-xs">
                          <Clock className="w-3 h-3" />{session.duration}s
                        </span>
                      )}
                    </div>

                    {/* Summary */}
                    {session.summary && (
                      <p className="text-white/45 text-xs mt-1.5 line-clamp-1">{session.summary}</p>
                    )}

                    {/* Topics */}
                    {session.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {session.topics.slice(0, 4).map(t => (
                          <span key={t} className="text-[10px] text-white/30 bg-white/4 border border-white/6 px-2 py-0.5 rounded-full capitalize">
                            {t.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: sentiment */}
                  <div className="text-right flex-shrink-0">
                    <span className="text-xs font-medium" style={{ color: sentimentColor }}>{sentimentLabel}</span>
                    {session.toolsUsed?.length > 0 && (
                      <p className="text-white/25 text-[10px] mt-1">{session.toolsUsed.length} tools</p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
