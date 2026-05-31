import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { SessionFollowUp, CXIntelligence } from '@astracx/shared';
import { GeminiMessage } from '../services/gemini.service';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const followUpSchema = {
  type: SchemaType.OBJECT,
  properties: {
    executiveSummary: { type: SchemaType.STRING, description: '2-3 sentence executive summary of the interaction' },
    resolutionStatus: { 
      type: SchemaType.STRING, 
      enum: ['full', 'partial', 'unresolved', 'escalated'],
      description: 'Overall resolution status of the session'
    },
    churnRiskFinal: { type: SchemaType.NUMBER, description: 'Final assessment of churn risk from 0.0 to 1.0' },
    npsImpact: { type: SchemaType.NUMBER, description: 'Estimated impact on NPS score, from -10 to +10' },
    keyInsight: { type: SchemaType.STRING, description: 'One-sentence takeaway for executives about this interaction' },
    recommendedFollowUpDate: { type: SchemaType.STRING, description: 'ISO date string if a follow up is needed, or null' },
    actionItems: {
      type: SchemaType.ARRAY,
      description: 'List of recommended follow-up actions',
      items: {
        type: SchemaType.OBJECT,
        properties: {
          type: { 
            type: SchemaType.STRING, 
            enum: ['send_followup_email', 'alert_cx_team', 'create_kb_entry', 'offer_discount', 'flag_product_issue', 'schedule_callback', 'none']
          },
          priority: { type: SchemaType.STRING, enum: ['low', 'medium', 'high'] },
          title: { type: SchemaType.STRING },
          description: { type: SchemaType.STRING }
        },
        required: ['type', 'priority', 'title', 'description']
      }
    }
  },
  required: ['executiveSummary', 'resolutionStatus', 'churnRiskFinal', 'npsImpact', 'keyInsight', 'actionItems']
};

export async function generateFollowUp(
  sessionId: string,
  transcript: GeminiMessage[],
  intelligenceTimeline: CXIntelligence[]
): Promise<SessionFollowUp> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: followUpSchema,
    }
  });

  const prompt = `You are a post-call quality and analytics agent.
Analyze the complete session transcript and the per-turn intelligence timeline.

Transcript:
${transcript.map(m => `${m.role}: ${m.parts[0].text}`).join('\n')}

Intelligence Timeline:
${JSON.stringify(intelligenceTimeline.map(i => ({ turn: i.turnIndex, intent: i.intent, emotion: i.emotionalState, frustration: i.frustrationScore, resolved: i.resolved })))}

Generate the executive summary, final churn risk, estimated NPS impact, key insights, and recommended action items.`;

  try {
    if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE');
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);

    return {
      sessionId,
      generatedAt: new Date(),
      executiveSummary: data.executiveSummary,
      resolutionStatus: data.resolutionStatus,
      churnRiskFinal: data.churnRiskFinal,
      npsImpact: data.npsImpact,
      keyInsight: data.keyInsight,
      recommendedFollowUpDate: data.recommendedFollowUpDate,
      actionItems: data.actionItems,
      status: 'pending'
    };
  } catch (error: any) {
    if (process.env.DEMO_MODE === 'true' || error.message?.includes('429')) {
      console.log('[FollowUpAgent] Triggering DEMO_MODE fallback');
      const isNegative = intelligenceTimeline.some(i => i.emotionalState === 'angry' || i.emotionalState === 'frustrated');
      
      return {
        sessionId,
        generatedAt: new Date(),
        executiveSummary: isNegative 
          ? 'Customer expressed high frustration. Agent handled the request and escalated/created a ticket.' 
          : 'Standard customer inquiry. Resolved successfully by the agent.',
        resolutionStatus: isNegative ? 'escalated' : 'full',
        churnRiskFinal: isNegative ? 0.8 : 0.05,
        npsImpact: isNegative ? -5 : 5,
        keyInsight: isNegative 
          ? 'High latency or missing orders are heavily driving frustration.' 
          : 'Customers are finding self-service helpful.',
        actionItems: isNegative ? [{
          type: 'alert_cx_team',
          priority: 'high',
          title: 'Review Negative Session',
          description: 'A customer experienced high frustration. Follow up within 2 hours.'
        }] : [],
        status: 'pending'
      };
    }
    console.error('[FollowUpAgent] Failed to generate follow-up:', error);
    return {
      sessionId,
      generatedAt: new Date(),
      executiveSummary: 'Session ended.',
      resolutionStatus: 'unresolved',
      churnRiskFinal: 0,
      npsImpact: 0,
      keyInsight: 'Unable to analyze session.',
      actionItems: [],
      status: 'pending'
    };
  }
}
