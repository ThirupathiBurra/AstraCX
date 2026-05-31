import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../lib/firebase';
import { GeminiMessage } from '../services/gemini.service';
import { executeTool } from '../services/tools.service';
import { runAgentPipeline } from '../agents/orchestrator';
import { generateFollowUp } from '../agents/followup.agent';
import {
  StartSessionRequest,
  StartSessionResponse,
  SendMessageRequest,
  EnhancedSendMessageResponse,
  EndSessionRequest,
  EnhancedEndSessionResponse,
  ToolName,
  CXIntelligence,
} from '@astracx/shared';

export const sessionRouter = Router();

// ─── Build system prompt from business config ──────────────────────────────────

function buildSystemPrompt(business: Record<string, unknown>): string {
  const persona = business.persona as { name: string; tone: string } || { name: 'Alex', tone: 'friendly' };
  return `You are ${persona.name}, the AI voice assistant for ${business.name}.
Your tone is ${persona.tone}.

CRITICAL VOICE RULES:
- Keep every response under 2 sentences — this is a voice conversation
- Never use markdown, bullet points, or special characters
- Speak naturally as if talking, not typing
- Use the search_faq tool before answering any factual question about the business
- If a customer seems frustrated after 3+ turns without resolution, use escalate_to_human
- Always confirm before creating tickets
- At the end of a resolved session, capture feedback using capture_feedback

You are currently helping a customer. Be warm, concise, and helpful.`;
}

// ─── POST /session/start ───────────────────────────────────────────────────────

sessionRouter.post('/start', async (req, res) => {
  try {
    const { businessId, customerId, context }: StartSessionRequest = req.body;
    if (!businessId) return res.status(400).json({ error: 'businessId is required' });

    const businessDoc = await db.collection('businesses').doc(businessId).get();
    if (!businessDoc.exists) return res.status(404).json({ error: 'Business not found' });

    const business = businessDoc.data()!;
    const sessionId = uuidv4();
    const resolvedCustomerId = customerId || uuidv4();

    const systemPrompt = business.systemPromptOverride || buildSystemPrompt(business);
    const enabledTools: ToolName[] = business.enabledTools || ['search_faq', 'create_ticket', 'escalate_to_human'];

    await db.collection('sessions').doc(sessionId).set({
      id: sessionId,
      businessId,
      customerId: resolvedCustomerId,
      status: 'active',
      startedAt: new Date(),
      sentiment: 'neutral',
      sentimentScore: 0,
      topics: [],
      escalated: false,
      toolsUsed: [],
      ...(context ? { context } : {}),
    });

    const response: StartSessionResponse = { sessionId, systemPrompt, enabledTools };
    return res.json(response);
  } catch (err) {
    console.error('[/session/start]', err);
    return res.status(500).json({ error: 'Failed to start session' });
  }
});

// ─── POST /session/message ─────────────────────────────────────────────────────

sessionRouter.post('/message', async (req, res) => {
  try {
    const { sessionId, transcript, turnId }: SendMessageRequest = req.body;
    if (!sessionId || !transcript) return res.status(400).json({ error: 'sessionId and transcript are required' });

    const sessionDoc = await db.collection('sessions').doc(sessionId).get();
    if (!sessionDoc.exists) return res.status(404).json({ error: 'Session not found' });

    const session = sessionDoc.data()!;
    const businessDoc = await db.collection('businesses').doc(session.businessId).get();
    const business = businessDoc.data()!;

    // Load conversation history from Firestore
    const messagesSnap = await db
      .collection(`sessions/${sessionId}/messages`)
      .orderBy('timestamp', 'asc')
      .limit(20)
      .get();

    const history: GeminiMessage[] = messagesSnap.docs
      .map(d => d.data())
      .reduce<GeminiMessage[]>((acc, msg) => {
        if (msg.role === 'user' || msg.role === 'assistant') {
          acc.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
          });
        }
        return acc;
      }, []);

    const systemPrompt = business.systemPromptOverride || buildSystemPrompt(business);
    const enabledTools: ToolName[] = business.enabledTools || ['search_faq', 'create_ticket', 'escalate_to_human'];

    // Save user message
    const userMsgId = `${turnId}-user`;
    await db.collection(`sessions/${sessionId}/messages`).doc(userMsgId).set({
      id: userMsgId,
      sessionId,
      role: 'user',
      content: transcript,
      timestamp: new Date(),
    });

    // Run multi-agent pipeline
    const result = await runAgentPipeline(
      sessionId,
      turnId,
      Math.floor(messagesSnap.size / 2) + 1,
      systemPrompt,
      history,
      transcript,
      enabledTools,
      (toolName, args) => executeTool(
        toolName as ToolName,
        args,
        sessionId,
        session.businessId,
        session.customerId
      )
    );

    // Save assistant message
    const assistantMsgId = `${turnId}-assistant`;
    await db.collection(`sessions/${sessionId}/messages`).doc(assistantMsgId).set({
      id: assistantMsgId,
      sessionId,
      role: 'assistant',
      content: result.response,
      timestamp: new Date(),
      toolsUsed: result.toolsUsed,
      intent: result.intent,
    });

    // Update session toolsUsed
    if (result.toolsUsed.length > 0) {
      const currentTools: ToolName[] = session.toolsUsed || [];
      const allTools = [...new Set([...currentTools, ...result.toolsUsed])];
      await db.collection('sessions').doc(sessionId).update({ toolsUsed: allTools });
    }

    const response: EnhancedSendMessageResponse = {
      response: result.response,
      toolsUsed: result.toolsUsed,
      intent: result.intent,
      cxIntelligence: result.cxIntelligence
    };
    return res.json(response);
  } catch (err) {
    console.error('[/session/message]', err);
    return res.status(500).json({ error: 'Failed to process message' });
  }
});

// ─── POST /session/end ────────────────────────────────────────────────────────

sessionRouter.post('/end', async (req, res) => {
  try {
    const { sessionId }: EndSessionRequest = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId is required' });

    const sessionDoc = await db.collection('sessions').doc(sessionId).get();
    if (!sessionDoc.exists) return res.status(404).json({ error: 'Session not found' });

    const session = sessionDoc.data()!;
    const startedAt = session.startedAt.toDate ? session.startedAt.toDate() : new Date(session.startedAt);
    const endedAt = new Date();
    const duration = Math.round((endedAt.getTime() - startedAt.getTime()) / 1000);

    // Build transcript for summarization
    const messagesSnap = await db
      .collection(`sessions/${sessionId}/messages`)
      .orderBy('timestamp', 'asc')
      .get();

    const history: GeminiMessage[] = messagesSnap.docs
      .map(d => d.data())
      .reduce<GeminiMessage[]>((acc, msg) => {
        if (msg.role === 'user' || msg.role === 'assistant') {
          acc.push({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
          });
        }
        return acc;
      }, []);

    // Build intelligence timeline
    const intelligenceSnap = await db
      .collection(`sessions/${sessionId}/intelligence`)
      .orderBy('timestamp', 'asc')
      .get();
      
    const intelligenceTimeline = intelligenceSnap.docs.map(d => d.data() as CXIntelligence);

    // Run FollowUp Agent
    const followUp = await generateFollowUp(sessionId, history, intelligenceTimeline);

    // Save followUp
    await db.collection(`sessions/${sessionId}/followup`).doc('result').set(followUp);

    // Update session record
    await db.collection('sessions').doc(sessionId).update({
      status: 'completed',
      endedAt,
      duration,
      summary: followUp.executiveSummary,
      sentiment: intelligenceTimeline.length > 0 ? (intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore > 0.2 ? 'positive' : intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore < -0.2 ? 'negative' : 'neutral') : 'neutral',
      sentimentScore: intelligenceTimeline.length > 0 ? intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore : 0,
      topics: [], // In full implementation, topic extraction would be separate or derived from intents
    });

    // Trigger analytics aggregation (fire-and-forget)
    updateDailyAnalytics(session.businessId, intelligenceTimeline.length > 0 ? intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore : 0, duration, session.toolsUsed, [])
      .catch(err => console.error('[Analytics]', err));

    const response: EnhancedEndSessionResponse = {
      summary: followUp.executiveSummary,
      sentiment: intelligenceTimeline.length > 0 ? (intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore > 0.2 ? 'positive' : intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore < -0.2 ? 'negative' : 'neutral') : 'neutral',
      sentimentScore: intelligenceTimeline.length > 0 ? intelligenceTimeline[intelligenceTimeline.length - 1].sentimentScore : 0,
      topics: [],
      duration,
      followUp,
      finalCxHealth: intelligenceTimeline.length > 0 ? intelligenceTimeline[intelligenceTimeline.length - 1].cxHealthScore : 50,
      churnRisk: followUp.churnRiskFinal
    };
    return res.json(response);
  } catch (err) {
    console.error('[/session/end]', err);
    return res.status(500).json({ error: 'Failed to end session' });
  }
});

// ─── GET /session/:sessionId/transcript ───────────────────────────────────────

sessionRouter.get('/:sessionId/transcript', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const messagesSnap = await db
      .collection(`sessions/${sessionId}/messages`)
      .orderBy('timestamp', 'asc')
      .get();

    const messages = messagesSnap.docs.map(d => d.data());
    return res.json({ sessionId, messages });
  } catch (err) {
    console.error('[/session/transcript]', err);
    return res.status(500).json({ error: 'Failed to fetch transcript' });
  }
});

// ─── Analytics Helper ─────────────────────────────────────────────────────────

async function updateDailyAnalytics(
  businessId: string,
  sentimentScore: number,
  duration: number,
  toolsUsed: string[],
  topics: string[]
) {
  const dateStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const docRef = db.collection(`analytics/${businessId}/daily`).doc(dateStr);

  await db.firestore.runTransaction(async (txn) => {
    const doc = await txn.get(docRef);
    if (!doc.exists) {
      const toolUsage: Record<string, number> = {};
      const topicMap: Record<string, number> = {};
      toolsUsed.forEach(t => { toolUsage[t] = 1; });
      topics.forEach(t => { topicMap[t] = 1; });

      txn.set(docRef, {
        businessId, date: dateStr, totalSessions: 1,
        avgSentiment: sentimentScore, avgDuration: duration,
        csatAvg: 0, escalationRate: 0, topTopics: topicMap, toolUsage,
      });
    } else {
      const d = doc.data()!;
      const n = d.totalSessions + 1;
      const toolUsage = { ...d.toolUsage };
      const topicMap = { ...d.topTopics };
      toolsUsed.forEach(t => { toolUsage[t] = (toolUsage[t] || 0) + 1; });
      topics.forEach(t => { topicMap[t] = (topicMap[t] || 0) + 1; });

      txn.update(docRef, {
        totalSessions: n,
        avgSentiment: (d.avgSentiment * (n - 1) + sentimentScore) / n,
        avgDuration: (d.avgDuration * (n - 1) + duration) / n,
        toolUsage,
        topTopics: topicMap,
      });
    }
  });
}
