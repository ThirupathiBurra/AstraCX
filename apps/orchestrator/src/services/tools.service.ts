import { db } from '../lib/firebase';
import { ToolName } from '@astracx/shared';
import { v4 as uuidv4 } from 'uuid';

// ─── search_faq ───────────────────────────────────────────────────────────────

export async function searchFaq(query: string, businessId: string) {
  const faqsSnap = await db.collection(`businesses/${businessId}/faqs`).limit(20).get();
  const faqs = faqsSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Array<{
    id: string; question: string; answer: string;
  }>;

  if (!faqs.length) return { answer: 'I don\'t have specific information on that. Let me connect you to a team member.', confidence: 0, source: 'none' };

  // Simple keyword matching (replace with vector search post-hackathon)
  const queryLower = query.toLowerCase();
  const scored = faqs.map(faq => {
    const qWords = faq.question.toLowerCase().split(/\s+/);
    const matches = qWords.filter(w => queryLower.includes(w)).length;
    return { ...faq, score: matches / qWords.length };
  }).sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (best.score > 0.15) {
    return { answer: best.answer, confidence: best.score, source: best.question };
  }

  return { answer: 'I couldn\'t find a specific answer for that. Would you like me to create a support ticket?', confidence: 0, source: 'none' };
}

// ─── create_ticket ────────────────────────────────────────────────────────────

export async function createTicket(summary: string, priority: string, customerId: string, sessionId: string, businessId: string) {
  const ticketId = uuidv4();
  await db.collection('tickets').doc(ticketId).set({
    id: ticketId,
    businessId,
    sessionId,
    customerId,
    summary,
    priority,
    status: 'open',
    createdAt: new Date(),
  });
  const estimatedResponseTime = priority === 'high' ? '1 hour' : priority === 'medium' ? '4 hours' : '24 hours';
  return { ticketId, estimatedResponseTime };
}

// ─── check_order_status ───────────────────────────────────────────────────────

export async function checkOrderStatus(orderId: string, _customerId?: string) {
  // Check Firestore orders first, fall back to mock data
  try {
    const orderDoc = await db.collection('orders').doc(orderId).get();
    if (orderDoc.exists) {
      const data = orderDoc.data()!;
      return { status: data.status, eta: data.eta, lastUpdate: data.lastUpdate };
    }
  } catch { /* fall through to mock */ }

  // Mock data for demo
  const mockStatuses: Record<string, { status: string; eta: string; lastUpdate: string }> = {
    'ORD-001': { status: 'Out for delivery', eta: 'Today by 6 PM', lastUpdate: '2 hours ago' },
    'ORD-002': { status: 'Processing', eta: '3-5 business days', lastUpdate: '1 hour ago' },
    'ORD-003': { status: 'Delivered', eta: 'Delivered yesterday at 2:34 PM', lastUpdate: 'Yesterday' },
  };

  return mockStatuses[orderId] || {
    status: 'Order not found',
    eta: 'Unknown',
    lastUpdate: 'N/A',
  };
}

// ─── escalate_to_human ────────────────────────────────────────────────────────

export async function escalateToHuman(reason: string, sessionId: string, businessId: string) {
  await db.collection('sessions').doc(sessionId).update({
    status: 'escalated',
    escalated: true,
    escalationReason: reason,
    escalatedAt: new Date(),
  });

  // Notify admins via Firestore (dashboard listens in real-time)
  await db.collection(`businesses/${businessId}/escalations`).add({
    sessionId,
    reason,
    timestamp: new Date(),
    status: 'pending',
  });

  return {
    agentName: 'Support Team',
    estimatedWait: '2-3 minutes',
    message: 'A human agent will join your conversation shortly.',
  };
}

// ─── capture_feedback ─────────────────────────────────────────────────────────

export async function captureFeedback(rating: number, sessionId: string, comment?: string) {
  await db.collection('sessions').doc(sessionId).update({
    csatRating: rating,
    feedback: { rating, comment: comment || '', capturedAt: new Date() },
  });
  return { success: true, message: 'Thank you for your feedback! We really appreciate it.' };
}

// ─── get_business_info ────────────────────────────────────────────────────────

export async function getBusinessInfo(businessId: string, infoType: string) {
  const businessDoc = await db.collection('businesses').doc(businessId).get();
  if (!businessDoc.exists) return { info: 'Business information not available.' };

  const data = businessDoc.data()!;
  const info = data[infoType] || data.info?.[infoType] || 'Information not available.';
  return { info: typeof info === 'string' ? info : JSON.stringify(info) };
}

// ─── Tool Router ──────────────────────────────────────────────────────────────

export async function executeTool(
  toolName: ToolName,
  args: Record<string, unknown>,
  sessionId: string,
  businessId: string,
  customerId: string
): Promise<unknown> {
  console.log(`[MCP] Executing tool: ${toolName}`, args);

  switch (toolName) {
    case 'search_faq':
      return searchFaq(args.query as string, args.businessId as string || businessId);
    case 'create_ticket':
      return createTicket(
        args.summary as string,
        args.priority as string,
        args.customerId as string || customerId,
        sessionId,
        businessId
      );
    case 'check_order_status':
      return checkOrderStatus(args.orderId as string, args.customerId as string);
    case 'escalate_to_human':
      return escalateToHuman(args.reason as string, args.sessionId as string || sessionId, businessId);
    case 'capture_feedback':
      return captureFeedback(args.rating as number, args.sessionId as string || sessionId, args.comment as string);
    case 'get_business_info':
      return getBusinessInfo(args.businessId as string || businessId, args.infoType as string);
    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
