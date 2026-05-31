'use client';
import { useEffect, useState } from 'react';
import { doc, onSnapshot, collection, query, orderBy } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { ArrowLeft, Clock, Wrench, AlertTriangle, Star } from 'lucide-react';
import Link from 'next/link';
import { use } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'tool';
  content: string;
  timestamp: { seconds: number };
  toolsUsed?: string[];
  intent?: string;
}

interface Session {
  id: string;
  status: string;
  startedAt: { seconds: number };
  endedAt?: { seconds: number };
  duration?: number;
  sentiment: string;
  sentimentScore: number;
  topics: string[];
  toolsUsed: string[];
  summary?: string;
  csatRating?: number;
  escalated: boolean;
}

export default function SessionDetailPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const [session, setSession] = useState<Session | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time session doc
    const unsub1 = onSnapshot(doc(firestore, 'sessions', sessionId), snap => {
      if (snap.exists()) setSession({ id: snap.id, ...snap.data() } as Session);
      setLoading(false);
    });

    // Real-time messages
    const q = query(
      collection(firestore, `sessions/${sessionId}/messages`),
      orderBy('timestamp', 'asc')
    );
    const unsub2 = onSnapshot(q, snap => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })) as Message[]);
    });

    return () => { unsub1(); unsub2(); };
  }, [sessionId]);

  if (loading) return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="h-8 w-40 skeleton rounded-lg mb-6" />
      <div className="flex flex-col gap-3">
        {[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
      </div>
    </div>
  );

  if (!session) return (
    <div className="p-6 text-center text-white/40">Session not found</div>
  );

  const sentimentColor = session.sentimentScore > 0.2 ? '#10b981' : session.sentimentScore < -0.2 ? '#ef4444' : '#f59e0b';
  const sentimentLabel = session.sentimentScore > 0.2 ? 'Positive' : session.sentimentScore < -0.2 ? 'Negative' : 'Neutral';

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in-up">
      {/* Back */}
      <Link href="/dashboard/sessions" className="flex items-center gap-2 text-white/40 hover:text-white text-sm mb-6 transition-colors w-fit">
        <ArrowLeft className="w-4 h-4" />
        Sessions
      </Link>

      {/* Session meta */}
      <div className="glass rounded-2xl p-5 mb-4">
        <div className="flex items-start justify-between flex-wrap gap-3 mb-4">
          <div>
            <p className="text-white/40 text-xs mb-1">Session ID</p>
            <p className="text-white font-mono text-sm">{session.id}</p>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-medium ${
            session.status === 'active' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' :
            session.status === 'escalated' ? 'bg-red-500/15 text-red-400 border border-red-500/25' :
            'bg-indigo-500/15 text-indigo-400 border border-indigo-500/25'
          }`}>
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <p className="text-white/30 text-[10px] mb-1">Sentiment</p>
            <p className="text-sm font-medium" style={{ color: sentimentColor }}>{sentimentLabel}</p>
          </div>
          <div>
            <p className="text-white/30 text-[10px] mb-1">Duration</p>
            <p className="text-sm text-white flex items-center gap-1">
              <Clock className="w-3 h-3 text-white/40" />
              {session.duration ? `${session.duration}s` : 'Active'}
            </p>
          </div>
          <div>
            <p className="text-white/30 text-[10px] mb-1">Tools Used</p>
            <p className="text-sm text-white flex items-center gap-1">
              <Wrench className="w-3 h-3 text-white/40" />
              {session.toolsUsed?.length || 0}
            </p>
          </div>
          <div>
            <p className="text-white/30 text-[10px] mb-1">CSAT</p>
            <p className="text-sm text-white flex items-center gap-1">
              <Star className="w-3 h-3 text-amber-400" />
              {session.csatRating ? `${session.csatRating}/5` : 'Not rated'}
            </p>
          </div>
        </div>

        {/* Topics */}
        {session.topics?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {session.topics.map(t => (
              <span key={t} className="text-[10px] text-white/35 bg-white/5 border border-white/8 px-2 py-0.5 rounded-full capitalize">
                {t.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}

        {/* Escalation notice */}
        {session.escalated && (
          <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-red-500/8 border border-red-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            <p className="text-xs text-red-300">This session was escalated to a human agent</p>
          </div>
        )}

        {/* AI Summary */}
        {session.summary && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-500/8 border border-indigo-500/15">
            <p className="text-[10px] text-indigo-400 mb-1.5 font-medium">AI Summary</p>
            <p className="text-white/65 text-xs leading-relaxed">{session.summary}</p>
          </div>
        )}
      </div>

      {/* Transcript */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-medium text-white/70 mb-4">Transcript · {messages.length} messages</h2>
        <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="text-white/25 text-xs text-center py-8">No messages recorded</p>
          ) : messages.map(msg => (
            <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                <div className="flex gap-1 px-1 mb-1">
                  {msg.toolsUsed.map(t => (
                    <span key={t} className="flex items-center gap-1 text-[9px] text-white/35 bg-white/5 px-2 py-0.5 rounded-full">
                      <Wrench className="w-2 h-2" />{t.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              )}
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                msg.role === 'user'
                  ? 'bg-indigo-500/25 border border-indigo-500/25 rounded-tr-sm text-white/85'
                  : 'bg-white/6 border border-white/8 rounded-tl-sm text-white/75'
              }`}>
                {msg.content}
              </div>
              <span className="text-white/20 text-[10px] px-1 mt-0.5">
                {msg.role === 'user' ? 'Customer' : 'AstraCX'} ·{' '}
                {msg.timestamp?.seconds
                  ? new Date(msg.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                  : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
