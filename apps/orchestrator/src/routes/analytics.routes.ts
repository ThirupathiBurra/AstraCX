import { Router } from 'express';
import { db } from '../lib/firebase';

export const analyticsRouter = Router();

// ─── GET /analytics/:businessId ───────────────────────────────────────────────

analyticsRouter.get('/:businessId', async (req, res) => {
  try {
    const { businessId } = req.params;
    const { from, to, granularity = 'daily' } = req.query;

    const fromDate = from ? new Date(from as string) : (() => {
      const d = new Date(); d.setDate(d.getDate() - 7); return d;
    })();
    const toDate = to ? new Date(to as string) : new Date();

    const fromStr = fromDate.toISOString().split('T')[0];
    const toStr = toDate.toISOString().split('T')[0];

    const analyticsSnap = await db
      .collection(`analytics/${businessId}/daily`)
      .where('date', '>=', fromStr)
      .where('date', '<=', toStr)
      .orderBy('date', 'asc')
      .get();

    const days = analyticsSnap.docs.map(d => d.data());

    // Aggregate
    const totalSessions = days.reduce((s, d) => s + (d.totalSessions || 0), 0);
    const avgSentiment = days.length
      ? days.reduce((s, d) => s + (d.avgSentiment || 0), 0) / days.length
      : 0;
    const avgDuration = days.length
      ? days.reduce((s, d) => s + (d.avgDuration || 0), 0) / days.length
      : 0;
    const csatAvg = days.length
      ? days.filter(d => d.csatAvg > 0).reduce((s, d) => s + d.csatAvg, 0) / (days.filter(d => d.csatAvg > 0).length || 1)
      : 0;

    // Merge topic maps
    const topTopics: Record<string, number> = {};
    days.forEach(d => {
      Object.entries(d.topTopics || {}).forEach(([t, c]) => {
        topTopics[t] = (topTopics[t] || 0) + (c as number);
      });
    });

    // Sentiment time series
    const sentimentSeries = days.map(d => ({
      date: d.date,
      sentiment: d.avgSentiment || 0,
      sessions: d.totalSessions || 0,
    }));

    return res.json({
      businessId,
      period: { from: fromStr, to: toStr },
      summary: { totalSessions, avgSentiment, avgDuration, csatAvg },
      sentimentSeries,
      topTopics: Object.entries(topTopics)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([topic, count]) => ({ topic, count })),
    });
  } catch (err) {
    console.error('[/analytics]', err);
    return res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// ─── GET /analytics/:businessId/sessions ──────────────────────────────────────

analyticsRouter.get('/:businessId/sessions', async (req, res) => {
  try {
    const { businessId } = req.params;
    const { limit = '20', status } = req.query;

    let query = db.collection('sessions')
      .where('businessId', '==', businessId)
      .orderBy('startedAt', 'desc')
      .limit(parseInt(limit as string));

    if (status) {
      query = db.collection('sessions')
        .where('businessId', '==', businessId)
        .where('status', '==', status)
        .orderBy('startedAt', 'desc')
        .limit(parseInt(limit as string));
    }

    const snap = await query.get();
    const sessions = snap.docs.map(d => {
      const data = d.data();
      return {
        ...data,
        startedAt: data.startedAt?.toDate?.()?.toISOString() || data.startedAt,
        endedAt: data.endedAt?.toDate?.()?.toISOString() || data.endedAt,
      };
    });

    return res.json({ sessions });
  } catch (err) {
    console.error('[/analytics/sessions]', err);
    return res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});
