import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { CXIntelligence, IntentAnalysis, ResolutionResult } from '@astracx/shared';
import { GeminiMessage } from '../services/gemini.service';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const analyticsSchema = {
  type: SchemaType.OBJECT,
  properties: {
    sentimentScore: { type: SchemaType.NUMBER, description: 'Sentiment from -1.0 (very negative) to 1.0 (very positive)' },
    frustrationScore: { type: SchemaType.NUMBER, description: 'Frustration level from 0.0 to 1.0' },
    churnRisk: { type: SchemaType.NUMBER, description: 'Risk of losing the customer based on this turn from 0.0 to 1.0' },
    nextBestAction: { 
      type: SchemaType.STRING, 
      enum: ['continue', 'escalate', 'offer_discount', 'follow_up_email', 'close', 'create_ticket', 'alert_team'],
      description: 'The recommended next best action for the system or agent'
    },
    nbaReason: { type: SchemaType.STRING, description: 'Reason for the recommended next best action' }
  },
  required: ['sentimentScore', 'frustrationScore', 'churnRisk', 'nextBestAction', 'nbaReason']
};

export async function computeCXIntelligence(
  userMessage: string,
  history: GeminiMessage[],
  intentAnalysis: IntentAnalysis,
  resolutionResult: ResolutionResult,
  turnId: string,
  turnIndex: number,
  sessionId: string
): Promise<CXIntelligence> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: analyticsSchema,
    }
  });

  const prompt = `You are a CX Intelligence analyst.
Analyze the latest turn of this customer service conversation.

Recent Context:
${history.slice(-2).map(m => `${m.role}: ${m.parts[0].text}`).join('\n')}

Latest Turn:
Customer: "${userMessage}"
Agent Intent Analysis: ${JSON.stringify(intentAnalysis)}
Agent Resolution: ${JSON.stringify(resolutionResult)}

Assess the sentiment, frustration, churn risk, and suggest the Next Best Action.`;

  let analyticsOutput: any;

  try {
    if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE');
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    analyticsOutput = JSON.parse(text);
  } catch (error: any) {
    if (process.env.DEMO_MODE === 'true' || error.message?.includes('429') || error.message?.includes('DEMO_MODE')) {
      console.log('[AnalyticsAgent] Triggering fallback logic');
      let sentimentScore = 0;
      let frustrationScore = 0;
      let churnRisk = 0;
      let nextBestAction: any = 'continue';

      if (intentAnalysis.emotionalState === 'angry') {
        sentimentScore = -0.8;
        frustrationScore = 0.9;
        churnRisk = 0.8;
        nextBestAction = 'escalate';
      } else if (intentAnalysis.emotionalState === 'frustrated') {
        sentimentScore = -0.5;
        frustrationScore = 0.6;
        churnRisk = 0.5;
        nextBestAction = 'offer_discount';
      } else if (intentAnalysis.emotionalState === 'satisfied') {
        sentimentScore = 0.8;
        frustrationScore = 0;
        churnRisk = 0.05;
      }

      analyticsOutput = {
        sentimentScore,
        frustrationScore,
        churnRisk,
        nextBestAction,
        nbaReason: 'Fallback logic triggered'
      };
    } else {
      throw error;
    }
  }

  const cxHealthScore = computeCXHealth(
    analyticsOutput.sentimentScore, 
    analyticsOutput.frustrationScore, 
    analyticsOutput.churnRisk,
    resolutionResult.resolutionConfidence
  );

  return {
    turnId,
    turnIndex,
    sessionId,
    timestamp: new Date(),
    sentimentScore: analyticsOutput.sentimentScore,
    frustrationScore: analyticsOutput.frustrationScore,
    emotionalState: intentAnalysis.emotionalState,
    resolutionConfidence: resolutionResult.resolutionConfidence,
    resolved: resolutionResult.resolved,
    churnRisk: analyticsOutput.churnRisk,
    cxHealthScore,
    nextBestAction: analyticsOutput.nextBestAction,
    nbaReason: analyticsOutput.nbaReason,
    intent: intentAnalysis.intent,
    urgency: intentAnalysis.urgency
  };
}

function computeCXHealth(sentimentScore: number, frustrationScore: number, churnRisk: number, resolutionConfidence: number = 0.5): number {
  let cxHealthScore = 100 
    - (frustrationScore * 40)
    + (resolutionConfidence * 30)
    + (sentimentScore * 20)
    - (churnRisk * 10);
    
  return Math.max(0, Math.min(100, cxHealthScore));
}
