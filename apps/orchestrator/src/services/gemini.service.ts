import { GoogleGenerativeAI, FunctionDeclaration, SchemaType } from '@google/generative-ai';
import { ToolName } from '@astracx/shared';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// ─── MCP Tool Declarations for Gemini Function Calling ────────────────────────

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: 'search_faq',
    description: 'Search the business FAQ knowledge base to answer a customer question. Use this before giving any factual answer about the business.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        query: { type: SchemaType.STRING, description: 'The customer question or topic to search for' },
        businessId: { type: SchemaType.STRING, description: 'The business ID to search FAQs for' },
      },
      required: ['query', 'businessId'],
    },
  },
  {
    name: 'create_ticket',
    description: 'Create a support ticket for an issue that cannot be resolved immediately.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        summary: { type: SchemaType.STRING, description: 'Brief description of the customer issue' },
        priority: { type: SchemaType.STRING, description: 'Ticket priority: low, medium, or high' },
        customerId: { type: SchemaType.STRING, description: 'The customer anonymous ID' },
      },
      required: ['summary', 'priority', 'customerId'],
    },
  },
  {
    name: 'check_order_status',
    description: 'Check the status of a customer order.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        orderId: { type: SchemaType.STRING, description: 'The order ID to look up' },
        customerId: { type: SchemaType.STRING, description: 'Optional customer ID for verification' },
      },
      required: ['orderId'],
    },
  },
  {
    name: 'escalate_to_human',
    description: 'Escalate the conversation to a human agent. Use when the customer is frustrated, requests a human, or the issue is too complex.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        reason: { type: SchemaType.STRING, description: 'Why escalation is needed' },
        sessionId: { type: SchemaType.STRING, description: 'Current session ID' },
      },
      required: ['reason', 'sessionId'],
    },
  },
  {
    name: 'capture_feedback',
    description: 'Capture customer satisfaction feedback at the end of a session.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        rating: { type: SchemaType.NUMBER, description: 'Rating from 1 to 5' },
        comment: { type: SchemaType.STRING, description: 'Optional feedback comment' },
        sessionId: { type: SchemaType.STRING, description: 'Session ID' },
      },
      required: ['rating', 'sessionId'],
    },
  },
  {
    name: 'get_business_info',
    description: 'Get specific business information like hours, location, or policies.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        businessId: { type: SchemaType.STRING, description: 'The business ID' },
        infoType: { type: SchemaType.STRING, description: 'Type of info: hours, location, or policies' },
      },
      required: ['businessId', 'infoType'],
    },
  },
];

// ─── Message Types ─────────────────────────────────────────────────────────────

export interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export interface GeminiOrchestrationResult {
  response: string;
  toolsUsed: ToolName[];
  intent: string;
}

// ─── Gemini Service ────────────────────────────────────────────────────────────

export async function runOrchestration(
  systemPrompt: string,
  history: GeminiMessage[],
  userMessage: string,
  enabledTools: ToolName[],
  toolExecutor: (name: string, args: Record<string, unknown>) => Promise<unknown>
): Promise<GeminiOrchestrationResult> {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt,
    tools: [
      {
        functionDeclarations: toolDeclarations.filter(t =>
          enabledTools.includes(t.name as ToolName)
        ),
      },
    ],
  });

  const chat = model.startChat({ history });
  const toolsUsed: ToolName[] = [];

  // First turn
  let result = await chat.sendMessage(userMessage);
  let response = result.response;

  // Agentic tool-use loop (max 3 rounds)
  let rounds = 0;
  while (response.functionCalls()?.length && rounds < 3) {
    rounds++;
    const calls = response.functionCalls()!;
    const toolResults = await Promise.all(
      calls.map(async (call) => {
        toolsUsed.push(call.name as ToolName);
        const toolResult = await toolExecutor(call.name, call.args as Record<string, unknown>);
        return {
          functionResponse: {
            name: call.name,
            response: { result: toolResult },
          },
        };
      })
    );

    result = await chat.sendMessage(toolResults);
    response = result.response;
  }

  const textResponse = response.text();
  const intent = detectIntent(userMessage);

  return { response: textResponse, toolsUsed, intent };
}

// ─── Summarization ────────────────────────────────────────────────────────────

export async function summarizeSession(
  transcript: string
): Promise<{ summary: string; sentiment: string; sentimentScore: number; topics: string[] }> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `Analyze this customer service conversation transcript and respond in JSON only.

Transcript:
${transcript}

Respond with exactly this JSON structure:
{
  "summary": "2-3 sentence summary of what happened",
  "sentiment": "positive|neutral|negative",
  "sentimentScore": <number between -1 and 1>,
  "topics": ["topic1", "topic2", "topic3"]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch {
    console.error('[Gemini] Failed to parse summarization JSON');
  }

  return {
    summary: 'Session completed.',
    sentiment: 'neutral',
    sentimentScore: 0,
    topics: ['general'],
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function detectIntent(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('order') || lower.includes('shipment') || lower.includes('delivery')) return 'order_inquiry';
  if (lower.includes('refund') || lower.includes('return') || lower.includes('cancel')) return 'refund_request';
  if (lower.includes('help') || lower.includes('problem') || lower.includes('issue')) return 'support_request';
  if (lower.includes('human') || lower.includes('agent') || lower.includes('person')) return 'escalation_request';
  if (lower.includes('hours') || lower.includes('location') || lower.includes('address')) return 'business_info';
  return 'general_inquiry';
}
