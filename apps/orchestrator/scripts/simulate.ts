import 'dotenv/config';
import { runAgentPipeline } from '../src/agents/orchestrator';
import { executeTool } from '../src/services/tools.service';
import { ToolName } from '@astracx/shared';
import { db } from '../src/lib/firebase';
import { v4 as uuidv4 } from 'uuid';

async function runSimulation() {
  console.log('--- STARTING END-TO-END VALIDATION ---');
  const sessionId = 'test-session-' + uuidv4();
  const businessId = 'demo-shopbot';
  
  // Create Session
  await db.collection('sessions').doc(sessionId).set({
    id: sessionId,
    businessId,
    createdAt: new Date(),
    status: 'active'
  });
  console.log('1. Session created in Firestore.');

  const journeys = [
    { name: 'Order Status', msg: 'Where is my order ORD-001?' },
    { name: 'Refund Request', msg: 'It is late, I want a refund.' },
    { name: 'Escalation', msg: 'Let me speak to a human now.' },
    { name: 'FAQ', msg: 'What is your return policy?' },
    { name: 'Negative Sentiment', msg: 'This is the worst service ever, I am extremely angry!' }
  ];

  let history: any[] = [];
  
  for (let i = 0; i < journeys.length; i++) {
    const journey = journeys[i];
    console.log(`\n\n--- Testing Journey: ${journey.name} ---`);
    const turnId = uuidv4();
    
    const res = await runAgentPipeline(
      sessionId,
      turnId,
      i + 1,
      "You are a helpful assistant.",
      history,
      journey.msg,
      ['check_order_status', 'create_ticket', 'search_faq', 'escalate_to_human'],
      (name: string, args: Record<string, unknown>) => executeTool(name as ToolName, args, sessionId, businessId, 'test-customer')
    );
    
    console.log(`Intent: ${res.intent}`);
    console.log(`Tools Used: ${res.toolsUsed.join(', ')}`);
    console.log(`CX Health: ${res.cxIntelligence.cxHealthScore}`);
    console.log(`Response: ${res.response}`);
    
    history.push({ role: 'user', parts: [{ text: journey.msg }] });
    history.push({ role: 'assistant', parts: [{ text: res.response }] });
  }

  // Verify tickets
  const tickets = await db.collection('tickets').where('sessionId', '==', sessionId).get();
  console.log(`\nTickets created: ${tickets.size}`);

  console.log('\n--- SIMULATION COMPLETE ---');
}

runSimulation().catch(console.error);
