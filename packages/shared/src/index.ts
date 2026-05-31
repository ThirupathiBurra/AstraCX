// ─── Business ─────────────────────────────────────────────────────────────────
export interface Business {
  id: string;
  name: string;
  industry: string;
  persona: {
    name: string;
    tone: 'professional' | 'friendly' | 'casual' | 'empathetic';
    avatar?: string;
  };
  enabledTools: ToolName[];
  systemPromptOverride?: string;
  createdAt: Date;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  embedding?: number[];
}

// ─── Session ──────────────────────────────────────────────────────────────────

export type SessionStatus = 'active' | 'completed' | 'escalated';
export type SentimentLabel = 'positive' | 'neutral' | 'negative';
export type MessageRole = 'user' | 'assistant' | 'tool';

export interface Session {
  id: string;
  businessId: string;
  customerId: string;
  status: SessionStatus;
  startedAt: Date;
  endedAt?: Date;
  duration?: number; // seconds
  summary?: string;
  sentiment: SentimentLabel;
  sentimentScore: number; // -1 to 1
  topics: string[];
  csatRating?: 1 | 2 | 3 | 4 | 5;
  escalated: boolean;
  toolsUsed: ToolName[];
}

export interface Message {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  toolName?: ToolName;
  toolResult?: Record<string, unknown>;
}

// ─── Tickets ──────────────────────────────────────────────────────────────────

export type TicketPriority = 'low' | 'medium' | 'high';
export type TicketStatus = 'open' | 'in_progress' | 'resolved';

export interface Ticket {
  id: string;
  businessId: string;
  sessionId: string;
  customerId: string;
  summary: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: Date;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface DailyAnalytics {
  businessId: string;
  date: string; // YYYY-MM-DD
  totalSessions: number;
  avgSentiment: number;
  avgDuration: number;
  csatAvg: number;
  escalationRate: number;
  topTopics: Record<string, number>;
  toolUsage: Record<string, number>;
}

// ─── MCP Tools ────────────────────────────────────────────────────────────────

export type ToolName =
  | 'search_faq'
  | 'create_ticket'
  | 'check_order_status'
  | 'escalate_to_human'
  | 'capture_feedback'
  | 'get_business_info';

// ─── API Contracts ─────────────────────────────────────────────────────────────

export interface StartSessionRequest {
  businessId: string;
  customerId?: string;
  context?: string;
}

export interface StartSessionResponse {
  sessionId: string;
  systemPrompt: string;
  enabledTools: ToolName[];
}

export interface SendMessageRequest {
  sessionId: string;
  transcript: string;
  turnId: string;
}

export interface SendMessageResponse {
  response: string;
  toolsUsed: ToolName[];
  intent: string;
}

export interface EndSessionRequest {
  sessionId: string;
}

export interface EndSessionResponse {
  summary: string;
  sentiment: SentimentLabel;
  sentimentScore: number;
  topics: string[];
  duration: number;
}

// ─── v2: Agent Pipeline Types ──────────────────────────────────────────────────

export type IntentCategory =
  | 'order_inquiry' | 'refund_request' | 'complaint' | 'general_inquiry'
  | 'escalation_request' | 'product_question' | 'billing_issue'
  | 'technical_support' | 'compliment';

export type EmotionalState = 'calm' | 'frustrated' | 'angry' | 'confused' | 'satisfied' | 'neutral';
export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';
export type NextBestAction = 'continue' | 'escalate' | 'offer_discount' | 'follow_up_email' | 'close' | 'create_ticket' | 'alert_team';
export type ResolutionStatus = 'full' | 'partial' | 'unresolved' | 'escalated';

export interface IntentAnalysis {
  intent: IntentCategory;
  entities: Record<string, string>;
  urgency: UrgencyLevel;
  emotionalState: EmotionalState;
  isFirstContact: boolean;
  topicShift: boolean;
  confidence: number;
}

export interface ResolutionResult {
  response: string;
  toolsUsed: ToolName[];
  resolutionConfidence: number;
  resolved: boolean;
  suggestedEscalation: boolean;
}

// ─── v2: CX Intelligence (per-turn) ────────────────────────────────────────────

export interface CXIntelligence {
  turnId: string;
  turnIndex: number;
  sessionId: string;
  timestamp: Date;
  sentimentScore: number;
  frustrationScore: number;
  emotionalState: EmotionalState;
  resolutionConfidence: number;
  resolved: boolean;
  churnRisk: number;
  cxHealthScore: number;
  nextBestAction: NextBestAction;
  nbaReason: string;
  intent: IntentCategory;
  urgency: UrgencyLevel;
}

// ─── v2: AI Follow-Up (post-session) ───────────────────────────────────────────

export type FollowUpActionType =
  | 'send_followup_email' | 'alert_cx_team' | 'create_kb_entry'
  | 'offer_discount' | 'flag_product_issue' | 'schedule_callback' | 'none';

export interface FollowUpAction {
  type: FollowUpActionType;
  priority: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  metadata?: Record<string, string>;
}

export interface SessionFollowUp {
  sessionId: string;
  generatedAt: Date;
  executiveSummary: string;
  resolutionStatus: ResolutionStatus;
  churnRiskFinal: number;
  npsImpact: number;
  actionItems: FollowUpAction[];
  recommendedFollowUpDate?: string;
  keyInsight: string;
  status: 'pending' | 'actioned' | 'dismissed';
}

// ─── v2: Executive KPIs ────────────────────────────────────────────────────────

export interface ExecutiveKPIs {
  businessId: string;
  computedAt: Date;
  period: '24h' | '7d' | '30d';
  cxHealthScore: number;
  npsEstimate: number;
  revenueAtRisk: number;
  deflectionRate: number;
  totalSessions: number;
  avgSessionDuration: number;
  escalationRate: number;
  firstContactResolutionRate: number;
  avgFrustrationScore: number;
  avgResolutionConfidence: number;
  avgChurnRisk: number;
  topFrustrationDrivers: Array<{ topic: string; score: number; count: number }>;
  topInsights: string[];
  pendingActions: number;
}

// ─── v2: Enhanced API Contracts ────────────────────────────────────────────────

export interface EnhancedSendMessageResponse {
  response: string;
  toolsUsed: ToolName[];
  intent: IntentCategory;
  cxIntelligence: CXIntelligence;
}

export interface EnhancedEndSessionResponse extends EndSessionResponse {
  followUp: SessionFollowUp;
  finalCxHealth: number;
  churnRisk: number;
}
