import { ToolName, EnhancedSendMessageResponse } from '@astracx/shared';
import { GeminiMessage } from '../services/gemini.service';
import { analyzeIntent } from './intent.agent';
import { generateResolution } from './resolution.agent';
import { computeCXIntelligence } from './analytics.agent';
import { db } from '../lib/firebase';
import { FieldValue } from 'firebase-admin/firestore';

export async function runAgentPipeline(
  sessionId: string,
  turnId: string,
  turnIndex: number,
  systemPrompt: string,
  history: GeminiMessage[],
  userMessage: string,
  enabledTools: ToolName[],
  toolExecutor: (name: string, args: Record<string, unknown>) => Promise<unknown>
): Promise<EnhancedSendMessageResponse> {
  console.log(`[Pipeline] Turn ${turnIndex} starting for session ${sessionId}`);

  // 1. Intent Agent
  const intentAnalysis = await analyzeIntent(userMessage, history);
  console.log(`[Pipeline] Intent detected: ${intentAnalysis.intent} (${intentAnalysis.emotionalState})`);

  // 2. Resolution Agent
  const resolutionResult = await generateResolution(
    systemPrompt,
    history,
    userMessage,
    intentAnalysis,
    enabledTools,
    toolExecutor
  );
  console.log(`[Pipeline] Resolution generated. Tools used: ${resolutionResult.toolsUsed.join(', ') || 'none'}`);

  // 3. Analytics Agent (CX Intelligence)
  const cxIntelligence = await computeCXIntelligence(
    userMessage,
    history,
    intentAnalysis,
    resolutionResult,
    turnId,
    turnIndex,
    sessionId
  );
  console.log(`[Pipeline] CX Health: ${cxIntelligence.cxHealthScore}, NBA: ${cxIntelligence.nextBestAction}`);

  // Store CX Intelligence in Firestore asynchronously
  db.collection(`sessions/${sessionId}/intelligence`).doc(turnId).set({
    ...cxIntelligence,
    timestamp: FieldValue.serverTimestamp()
  }).catch(err => console.error('[Pipeline] Error saving CX Intelligence:', err));

  return {
    response: resolutionResult.response,
    toolsUsed: resolutionResult.toolsUsed,
    intent: intentAnalysis.intent,
    cxIntelligence
  };
}
