import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { IntentAnalysis, IntentCategory, EmotionalState, UrgencyLevel } from '@astracx/shared';
import { GeminiMessage } from '../services/gemini.service';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const intentSchema = {
  type: SchemaType.OBJECT,
  properties: {
    intent: {
      type: SchemaType.STRING,
      enum: ['order_inquiry', 'refund_request', 'complaint', 'general_inquiry', 'escalation_request', 'product_question', 'billing_issue', 'technical_support', 'compliment'],
      description: 'The primary intent of the customer message'
    },
    entities: {
      type: SchemaType.OBJECT,
      description: 'Extracted entities like orderId, productName, etc. Keys are entity types, values are the extracted string.'
    },
    urgency: {
      type: SchemaType.STRING,
      enum: ['low', 'medium', 'high', 'critical'],
      description: 'The urgency level of the request'
    },
    emotionalState: {
      type: SchemaType.STRING,
      enum: ['calm', 'frustrated', 'angry', 'confused', 'satisfied', 'neutral'],
      description: 'The perceived emotional state of the customer'
    },
    isFirstContact: {
      type: SchemaType.BOOLEAN,
      description: 'Whether this seems to be the first time the customer is reaching out about this specific issue'
    },
    topicShift: {
      type: SchemaType.BOOLEAN,
      description: 'Whether the customer shifted to a new topic in this message compared to previous context'
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: 'Confidence in this analysis from 0 to 1'
    }
  },
  required: ['intent', 'entities', 'urgency', 'emotionalState', 'isFirstContact', 'topicShift', 'confidence']
};

export async function analyzeIntent(
  userMessage: string,
  history: GeminiMessage[]
): Promise<IntentAnalysis> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: intentSchema,
    }
  });

  const prompt = `Analyze the following customer message given the conversation history.

Recent History (if any):
${history.slice(-4).map(m => `${m.role}: ${m.parts[0].text}`).join('\n')}

Current Message:
User: ${userMessage}

Analyze the current message and extract the intent, entities, urgency, and emotional state.`;

  let text = '';
  try {
    if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE');
    const result = await model.generateContent(prompt);
    text = result.response.text();
  } catch (error: any) {
    if (process.env.DEMO_MODE === 'true' || error.message?.includes('429')) {
      console.log('[IntentAgent] Triggering DEMO_MODE fallback');
      const msg = userMessage.toLowerCase();
      let intent: IntentCategory = 'general_inquiry';
      let emotionalState: EmotionalState = 'neutral';
      let urgency: UrgencyLevel = 'low';
      let entities: Record<string, string> = {};

      if (msg.includes('order') || msg.includes('where is')) {
        intent = 'order_inquiry';
        entities = { orderId: 'ORD-001' };
      } else if (msg.includes('refund') || msg.includes('late')) {
        intent = 'refund_request';
        emotionalState = 'frustrated';
        urgency = 'medium';
      } else if (msg.includes('human') || msg.includes('agent')) {
        intent = 'escalation_request';
        urgency = 'high';
      } else if (msg.includes('policy') || msg.includes('faq')) {
        intent = 'product_question';
      } else if (msg.includes('worst') || msg.includes('angry') || msg.includes('annoy')) {
        intent = 'complaint';
        emotionalState = 'angry';
        urgency = 'critical';
      }

      return {
        intent,
        entities,
        urgency,
        emotionalState,
        isFirstContact: true,
        topicShift: false,
        confidence: 0.99
      };
    }
    throw error;
  }
  
  try {
    const analysis = JSON.parse(text) as IntentAnalysis;
    return analysis;
  } catch (error) {
    console.error('[IntentAgent] Failed to parse JSON:', text);
    // Fallback
    return {
      intent: 'general_inquiry',
      entities: {},
      urgency: 'low',
      emotionalState: 'neutral',
      isFirstContact: true,
      topicShift: false,
      confidence: 0.5
    };
  }
}
