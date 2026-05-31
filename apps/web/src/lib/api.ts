const ORCHESTRATOR_URL = process.env.NEXT_PUBLIC_ORCHESTRATOR_URL || 'http://localhost:8080';

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${ORCHESTRATOR_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const orchestratorApi = {
  startSession: (businessId: string, customerId?: string) =>
    apiFetch<{ sessionId: string; systemPrompt: string; enabledTools: string[] }>('/session/start', {
      method: 'POST',
      body: JSON.stringify({ businessId, customerId }),
    }),

  sendMessage: (sessionId: string, transcript: string) =>
    apiFetch<{ response: string; toolsUsed: string[]; intent: string }>('/session/message', {
      method: 'POST',
      body: JSON.stringify({ sessionId, transcript, turnId: `${Date.now()}` }),
    }),

  endSession: (sessionId: string) =>
    apiFetch<{ summary: string; sentiment: string; sentimentScore: number; topics: string[]; duration: number }>('/session/end', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),

  getTranscript: (sessionId: string) =>
    apiFetch<{ sessionId: string; messages: unknown[] }>(`/session/${sessionId}/transcript`),

  getAnalytics: (businessId: string, from?: string, to?: string) =>
    apiFetch<{
      summary: { totalSessions: number; avgSentiment: number; avgDuration: number; csatAvg: number };
      sentimentSeries: Array<{ date: string; sentiment: number; sessions: number }>;
      topTopics: Array<{ topic: string; count: number }>;
    }>(`/analytics/${businessId}?${new URLSearchParams({ ...(from && { from }), ...(to && { to }) })}`),

  getSessions: (businessId: string, limit = 20) =>
    apiFetch<{ sessions: unknown[] }>(`/analytics/${businessId}/sessions?limit=${limit}`),
};
