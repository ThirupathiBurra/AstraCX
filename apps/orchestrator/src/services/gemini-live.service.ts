import WebSocket from 'ws';
import { ToolName } from '@astracx/shared';
import { toolDeclarations } from './gemini.service';
import { executeTool } from './tools.service';

const GEMINI_WS_URL = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${process.env.GEMINI_API_KEY}`;

export class GeminiLiveSession {
  private ws: WebSocket | null = null;
  public onAudioData?: (base64Data: string) => void;
  public onTextContent?: (text: string) => void;
  public onTurnComplete?: () => void;
  public onError?: (err: Error) => void;
  public onClose?: () => void;

  constructor(
    private systemPrompt: string,
    private enabledTools: ToolName[],
    private sessionId: string,
    private businessId: string,
    private customerId: string
  ) {}

  public connect() {
    this.ws = new WebSocket(GEMINI_WS_URL);

    this.ws.on('open', () => {
      console.log(`[GeminiLive] Connected for session ${this.sessionId}`);
      this.sendSetup();
    });

    this.ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        await this.handleMessage(message);
      } catch (err) {
        console.error('[GeminiLive] Parse error:', err);
      }
    });

    this.ws.on('error', (err) => {
      console.error(`[GeminiLive] Error in session ${this.sessionId}:`, err);
      if (this.onError) this.onError(err);
    });

    this.ws.on('close', () => {
      console.log(`[GeminiLive] Closed for session ${this.sessionId}`);
      if (this.onClose) this.onClose();
    });
  }

  public disconnect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
  }

  public sendAudio(base64Data: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({
      realtimeInput: {
        mediaChunks: [{
          mimeType: 'audio/pcm;rate=16000',
          data: base64Data
        }]
      }
    }));
  }

  public sendClientContent(text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({
      clientContent: {
        turns: [{
          role: 'user',
          parts: [{ text }]
        }],
        turnComplete: true
      }
    }));
  }

  private sendSetup() {
    if (!this.ws) return;
    this.ws.send(JSON.stringify({
      setup: {
        model: 'models/gemini-2.0-flash-exp',
        systemInstruction: {
          parts: [{ text: this.systemPrompt }]
        },
        tools: [{
          functionDeclarations: toolDeclarations.filter(t => this.enabledTools.includes(t.name as ToolName))
        }],
        generationConfig: {
          responseModalities: ['AUDIO'] // We want AUDIO back
        }
      }
    }));
  }

  private async handleMessage(message: any) {
    if (message.serverContent) {
      const modelTurn = message.serverContent.modelTurn;
      if (modelTurn) {
        for (const part of modelTurn.parts) {
          if (part.text && this.onTextContent) {
            this.onTextContent(part.text);
          }
          if (part.inlineData && part.inlineData.data && this.onAudioData) {
            this.onAudioData(part.inlineData.data);
          }
          if (part.functionCall) {
            await this.handleFunctionCall(part.functionCall);
          }
        }
      }

      if (message.serverContent.turnComplete && this.onTurnComplete) {
        this.onTurnComplete();
      }
    }
  }

  private async handleFunctionCall(call: any) {
    console.log(`[GeminiLive] Tool call: ${call.name}`);
    try {
      const result = await executeTool(
        call.name as ToolName,
        call.args || {},
        this.sessionId,
        this.businessId,
        this.customerId
      );

      this.ws?.send(JSON.stringify({
        toolResponse: {
          functionResponses: [{
            id: call.id, // Assuming id exists or map appropriately
            name: call.name,
            response: { result }
          }]
        }
      }));
    } catch (err: any) {
      console.error(`[GeminiLive] Tool execution failed:`, err);
      this.ws?.send(JSON.stringify({
        toolResponse: {
          functionResponses: [{
            id: call.id,
            name: call.name,
            response: { error: err.message }
          }]
        }
      }));
    }
  }
}
