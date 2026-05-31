import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { URL } from 'url';
import { db } from '../lib/firebase';
import { GeminiLiveSession } from '../services/gemini-live.service';
import { ToolName } from '@astracx/shared';

// Helper for system prompt (duplicated from session.routes for now, ideally extracted)
function buildSystemPrompt(business: any): string {
  const persona = business.persona || { name: 'Alex', tone: 'friendly' };
  return `You are ${persona.name}, the AI voice assistant for ${business.name}.
Your tone is ${persona.tone}.
Keep every response under 2 sentences — this is a voice conversation.
Use the search_faq tool before answering any factual question about the business.
Always confirm before creating tickets.`;
}

export function setupLiveWebSockets(server: HttpServer) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '', `http://${request.headers.host}`);
    if (url.pathname === '/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  wss.on('connection', async (ws: WebSocket, request) => {
    console.log('[LiveRouter] New WebSocket connection established');
    const url = new URL(request.url || '', `http://${request.headers.host}`);
    const businessId = url.searchParams.get('businessId');
    const sessionId = url.searchParams.get('sessionId');
    const customerId = url.searchParams.get('customerId') || 'anon';

    if (!businessId || !sessionId) {
      ws.close(1008, 'Missing businessId or sessionId');
      return;
    }

    try {
      const businessDoc = await db.collection('businesses').doc(businessId).get();
      if (!businessDoc.exists) {
        ws.close(1008, 'Business not found');
        return;
      }
      const business = businessDoc.data()!;
      const systemPrompt = business.systemPromptOverride || buildSystemPrompt(business);
      const enabledTools: ToolName[] = business.enabledTools || ['search_faq'];

      const liveSession = new GeminiLiveSession(
        systemPrompt,
        enabledTools,
        sessionId,
        businessId,
        customerId
      );

      // Map browser WS to Gemini WS
      liveSession.onAudioData = (base64) => {
        ws.send(JSON.stringify({ type: 'audio', data: base64 }));
      };
      
      liveSession.onTextContent = (text) => {
        ws.send(JSON.stringify({ type: 'text', text }));
      };

      liveSession.onTurnComplete = () => {
        ws.send(JSON.stringify({ type: 'turnComplete' }));
      };

      liveSession.onError = (err) => {
        ws.send(JSON.stringify({ type: 'error', message: err.message }));
      };

      liveSession.connect();

      // Handle messages from Browser
      ws.on('message', (data) => {
        try {
          const msg = JSON.parse(data.toString());
          if (msg.type === 'audio') {
            liveSession.sendAudio(msg.data); // expecting base64 PCM
          } else if (msg.type === 'text') {
            liveSession.sendClientContent(msg.text);
          }
        } catch (e) {
          console.error('[LiveRouter] Invalid message from client', e);
        }
      });

      ws.on('close', () => {
        console.log('[LiveRouter] Client disconnected');
        liveSession.disconnect();
      });

    } catch (err) {
      console.error('[LiveRouter] Init error:', err);
      ws.close(1011, 'Internal error');
    }
  });
}
