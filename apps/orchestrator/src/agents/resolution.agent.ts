import { GoogleGenerativeAI, FunctionDeclaration, SchemaType } from '@google/generative-ai';
import { IntentAnalysis, ResolutionResult, ToolName } from '@astracx/shared';
import { GeminiMessage, toolDeclarations } from '../services/gemini.service';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const resolutionSchema = {
  type: SchemaType.OBJECT,
  properties: {
    response: { type: SchemaType.STRING, description: 'The text to speak aloud to the customer' },
    resolutionConfidence: { type: SchemaType.NUMBER, description: 'Confidence that the issue is resolved or addressed in this turn (0 to 1)' },
    resolved: { type: SchemaType.BOOLEAN, description: 'Whether the issue is considered fully resolved now' },
    suggestedEscalation: { type: SchemaType.BOOLEAN, description: 'Whether this turn suggests the session should be escalated' }
  },
  required: ['response', 'resolutionConfidence', 'resolved', 'suggestedEscalation']
};

export async function generateResolution(
  systemPrompt: string,
  history: GeminiMessage[],
  userMessage: string,
  intentAnalysis: IntentAnalysis,
  enabledTools: ToolName[],
  toolExecutor: (name: string, args: Record<string, unknown>) => Promise<unknown>
): Promise<ResolutionResult> {
  // Use function calling first to get necessary context
  const toolModel = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: systemPrompt + `\n\nCurrent Intent Context: ${JSON.stringify(intentAnalysis)}`,
    tools: [
      {
        functionDeclarations: toolDeclarations.filter(t =>
          enabledTools.includes(t.name as ToolName)
        ),
      },
    ],
  });

  let result;
  let response;
  const toolsUsed: ToolName[] = [];
  let rounds = 0;

  try {
    if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE');
    const chat = toolModel.startChat({ history });
    result = await chat.sendMessage(userMessage);
    response = result.response;

    // Agentic tool-use loop (max 3 rounds)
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
  } catch (error: any) {
    if (process.env.DEMO_MODE === 'true' || error.message?.includes('429')) {
      console.log('[ResolutionAgent] Triggering DEMO_MODE fallback');
      let fallbackResponse = "I'm here to help. Could you provide more details?";
      
      if (intentAnalysis.intent === 'order_inquiry' && enabledTools.includes('check_order_status')) {
        const orderId = intentAnalysis.entities?.orderId || 'ORD-001';
        toolsUsed.push('check_order_status');
        const status = await toolExecutor('check_order_status', { orderId });
        fallbackResponse = `I checked on your order ${orderId}. It is currently ${(status as any).status} with an ETA of ${(status as any).eta}.`;
      } else if (intentAnalysis.intent === 'refund_request' && enabledTools.includes('create_ticket')) {
        toolsUsed.push('create_ticket');
        await toolExecutor('create_ticket', { summary: 'Refund request due to delay', priority: 'high' });
        fallbackResponse = "I completely understand your frustration. I have created a priority support ticket for your refund request, and our team will reach out within 1 hour.";
      } else if (intentAnalysis.intent === 'escalation_request' && enabledTools.includes('escalate_to_human')) {
        toolsUsed.push('escalate_to_human');
        await toolExecutor('escalate_to_human', { reason: 'Customer requested human agent' });
        fallbackResponse = "I'm transferring you to a human agent right now. They should be with you in 2-3 minutes.";
      } else if (intentAnalysis.intent === 'product_question' && enabledTools.includes('search_faq')) {
        toolsUsed.push('search_faq');
        const faq = await toolExecutor('search_faq', { query: userMessage });
        fallbackResponse = (faq as any).answer || "Our return policy allows returns within 30 days.";
      } else if (intentAnalysis.intent === 'complaint' && enabledTools.includes('create_ticket')) {
        toolsUsed.push('create_ticket');
        await toolExecutor('create_ticket', { summary: 'Customer complaint', priority: 'critical' });
        fallbackResponse = "I am so sorry for this experience. I've flagged this to our management team immediately via a priority ticket.";
      }

      return {
        response: fallbackResponse,
        toolsUsed,
        resolutionConfidence: 0.8,
        resolved: intentAnalysis.intent !== 'escalation_request',
        suggestedEscalation: intentAnalysis.intent === 'escalation_request'
      };
    }
    throw error;
  }

  // If the final response is just text, we can use it, but to get structured output
  // we do a final pass with structured output generation.
  const finalResponseText = response.text();
  
  // Now ask the model to format the final response and assess resolution
  const formattingModel = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: resolutionSchema
    }
  });

  const formattingPrompt = `You are the resolution agent. 
You just handled the following user message: "${userMessage}"
And you generated the following response content: "${finalResponseText}"

Format your response for the user, and evaluate the resolution status.
Make sure the response is natural and suitable for text-to-speech.`;

  let text = '';
  try {
    if (process.env.DEMO_MODE === 'true') throw new Error('DEMO_MODE');
    const formatResult = await formattingModel.generateContent(formattingPrompt);
    text = formatResult.response.text();
    const formatted = JSON.parse(text);
    return {
      response: formatted.response || finalResponseText,
      toolsUsed,
      resolutionConfidence: formatted.resolutionConfidence ?? 0.5,
      resolved: formatted.resolved ?? false,
      suggestedEscalation: formatted.suggestedEscalation ?? false
    };
  } catch (error: any) {
    if (process.env.DEMO_MODE !== 'true' && !error.message?.includes('429')) {
      console.error('[ResolutionAgent] Failed to format JSON:', text || error.message);
    }
    return {
      response: finalResponseText,
      toolsUsed,
      resolutionConfidence: 0.8,
      resolved: true,
      suggestedEscalation: false
    };
  }
}
