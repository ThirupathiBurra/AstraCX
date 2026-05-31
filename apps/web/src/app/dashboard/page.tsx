'use client';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { firestore } from '@/lib/firebase';
import { BarChart3, Mic, PhoneCall, TrendingUp, AlertTriangle, Clock, Star, Users } from 'lucide-react';
import { orchestratorApi } from '@/lib/api';
import { SentimentChart } from '@/components/dashboard/SentimentChart';
import { TopicHeatmap } from '@/components/dashboard/TopicHeatmap';
import { LiveSessionFeed } from '@/components/dashboard/LiveSessionFeed';
import { KPICard } from '@/components/dashboard/KPICard';

const DEMO_BUSINESS_ID = process.env.NEXT_PUBLIC_DEMO_BUSINESS_ID || 'demo-shopbot';

interface Analytics {
  summary: {
    totalSessions: number;
    avgSentiment: number;
    avgDuration: number;
    csatAvg: number;
  };
  sentimentSeries: Array<{ date: string; sentiment: number; sessions: number }>;
  topTopics: Array<{ topic: string; count: number }>;
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [activeSessions, setActiveSessions] = useState(0);
  const [escalations, setEscalations] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load analytics from API
    orchestratorApi.getAnalytics(DEMO_BUSINESS_ID)
      .then(data => { setAnalytics(data); setLoading(false); })
      .catch(() => setLoading(false));

    // Real-time active session count
    const activeQ = query(
      collection(firestore, 'sessions'),
      where('businessId', '==', DEMO_BUSINESS_ID),
      where('status', '==', 'active')
    );
    const unsub1 = onSnapshot(activeQ, snap => setActiveSessions(snap.size));

    // Real-time escalation count
    const escalQ = query(
      collection(firestore, 'sessions'),
      where('businessId', '==', DEMO_BUSINESS_ID),
      where('status', '==', 'escalated'),
      where('escalated', '==', true)
    );
    const unsub2 = onSnapshot(escalQ, snap => setEscalations(snap.size));

    return () => { unsub1(); unsub2(); };
  }, []);

  const sentimentLabel = analytics
    ? analytics.summary.avgSentiment > 0.2 ? 'Positive' : analytics.summary.avgSentiment < -0.2 ? 'Negative' : 'Neutral'
    : '—';

  const sentimentColor = analytics
    ? analytics.summary.avgSentiment > 0.2 ? '#10b981' : analytics.summary.avgSentiment < -0.2 ? '#ef4444' : '#f59e0b'
    : '#6366f1';

  return (
    <div className="flex flex-col gap-6 p-6 max-w-7xl mx-auto w-full animate-fade-in-up">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">CX Dashboard</h1>
          <p className="text-white/40 text-sm mt-0.5">ShopBot AI · Last 7 days</p>
        </div>
        <div className="flex items-center gap-2">
          {activeSessions > 0 && (
            <div className="badge-active animate-pulse">
              <PhoneCall className="w-3 h-3" />
              {activeSessions} live
            </div>
          )}
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          icon={Mic}
          label="Total Sessions"
          value={loading ? '...' : analytics?.summary.totalSessions.toString() || '0'}
          trend="+12% vs last week"
          trendUp
          color="#6366f1"
        />
        <KPICard
          icon={TrendingUp}
          label="Avg Sentiment"
          value={loading ? '...' : sentimentLabel}
          trend={loading ? '' : `Score: ${analytics?.summary?.avgSentiment?.toFixed(2) ?? 'N/A'}`}
          trendUp={analytics ? (analytics.summary?.avgSentiment ?? 0) > 0 : true}
          color={sentimentColor}
        />
        <KPICard
          icon={Star}
          label="CSAT Score"
          value={loading ? '...' : analytics?.summary?.csatAvg ? `${analytics.summary.csatAvg.toFixed(1)}/5` : 'N/A'}
          trend="Customer satisfaction"
          color="#f59e0b"
        />
        <KPICard
          icon={Clock}
          label="Avg Duration"
          value={loading ? '...' : analytics?.summary?.avgDuration ? `${Math.round(analytics.summary.avgDuration)}s` : '0s'}
          trend="Per session"
          color="#10b981"
        />
      </div>

      {/* Escalation alert */}
      {escalations > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/25">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300">
            <span className="font-medium">{escalations} session{escalations > 1 ? 's' : ''}</span> waiting for human agent response
          </p>
          <a href="/dashboard/sessions?status=escalated" className="ml-auto text-xs text-red-400 hover:text-red-300 underline underline-offset-2">
            View →
          </a>
        </div>
      )}

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Sentiment over time */}
        <div className="lg:col-span-2 glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-medium text-white/80">Sentiment Trend</h2>
          </div>
          {loading ? (
            <div className="h-48 skeleton" />
          ) : (
            <SentimentChart data={analytics?.sentimentSeries || []} />
          )}
        </div>

        {/* Topic heatmap */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-medium text-white/80">Top Topics</h2>
          </div>
          {loading ? (
            <div className="h-48 skeleton" />
          ) : (
            <TopicHeatmap topics={analytics?.topTopics || []} />
          )}
        </div>
      </div>

      {/* Live session feed */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-5">
          <Users className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-medium text-white/80">Recent Sessions</h2>
          <a href="/dashboard/sessions" className="ml-auto text-xs text-white/35 hover:text-white/60 transition-colors">
            View all →
          </a>
        </div>
        <LiveSessionFeed businessId={DEMO_BUSINESS_ID} />
      </div>
    </div>
  );
}
