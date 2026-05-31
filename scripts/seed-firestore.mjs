#!/usr/bin/env node
/**
 * Firestore Seed Script for AstraCX Demo
 * Run: node scripts/seed-firestore.mjs
 * Requires: FIREBASE_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS env vars
 */
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Init Firebase Admin ───────────────────────────────────────────────────────
const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS ||
  join(__dirname, '../service-account.json');

try {
  const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
  if (!getApps().length) initializeApp({ credential: cert(serviceAccount) });
} catch {
  console.error('❌ Could not load service account. Set GOOGLE_APPLICATION_CREDENTIALS');
  process.exit(1);
}

const db = getFirestore();

// ─── Seed Data ─────────────────────────────────────────────────────────────────

const BUSINESS_ID = 'demo-shopbot';

const business = {
  id: BUSINESS_ID,
  name: 'ShopBot AI',
  industry: 'E-commerce',
  persona: {
    name: 'Maya',
    tone: 'friendly',
    avatar: null,
  },
  enabledTools: [
    'search_faq',
    'create_ticket',
    'check_order_status',
    'escalate_to_human',
    'capture_feedback',
    'get_business_info',
  ],
  info: {
    hours: 'We are open Monday to Friday, 9 AM to 6 PM EST, and Saturday 10 AM to 4 PM.',
    location: 'Our headquarters is in San Francisco, CA. We ship worldwide.',
    policies: 'We offer free returns within 30 days of purchase. Refunds are processed within 5-7 business days.',
  },
  createdAt: new Date(),
};

const faqs = [
  {
    id: 'faq-1',
    question: 'What is your return policy?',
    answer: 'We offer free returns within 30 days of purchase. Just initiate a return from your account and we will email you a prepaid label.',
  },
  {
    id: 'faq-2',
    question: 'How long does shipping take?',
    answer: 'Standard shipping takes 5 to 7 business days. Express shipping is 2 business days. Overnight shipping is also available at checkout.',
  },
  {
    id: 'faq-3',
    question: 'Can I change or cancel my order?',
    answer: 'You can cancel or change your order within 1 hour of placing it. After that, the order is sent to our warehouse and cannot be modified.',
  },
  {
    id: 'faq-4',
    question: 'Do you offer international shipping?',
    answer: 'Yes, we ship to over 50 countries worldwide. International orders typically arrive in 7 to 14 business days.',
  },
  {
    id: 'faq-5',
    question: 'How do I track my order?',
    answer: 'You will receive a tracking email once your order ships. You can also check order status by providing your order ID here, and I can look it up for you.',
  },
  {
    id: 'faq-6',
    question: 'What payment methods do you accept?',
    answer: 'We accept all major credit cards, PayPal, Apple Pay, Google Pay, and buy-now-pay-later options like Afterpay.',
  },
  {
    id: 'faq-7',
    question: 'Is my payment information secure?',
    answer: 'Absolutely. All transactions are encrypted with TLS and we are PCI DSS compliant. We never store your full card details.',
  },
  {
    id: 'faq-8',
    question: 'How do I contact customer support?',
    answer: 'You can reach us by chat right here, by email at support@shopbot.ai, or by phone Monday to Friday 9 AM to 6 PM EST.',
  },
];

const mockOrders = [
  {
    id: 'ORD-001',
    customerId: 'demo-customer',
    status: 'Out for delivery',
    eta: 'Today by 6 PM',
    lastUpdate: '2 hours ago',
    items: ['Blue Wireless Headphones', 'USB-C Cable'],
    total: 89.99,
  },
  {
    id: 'ORD-002',
    customerId: 'demo-customer',
    status: 'Processing',
    eta: '3-5 business days',
    lastUpdate: '1 hour ago',
    items: ['Mechanical Keyboard'],
    total: 149.99,
  },
  {
    id: 'ORD-003',
    customerId: 'demo-customer-2',
    status: 'Delivered',
    eta: 'Delivered yesterday at 2:34 PM',
    lastUpdate: 'Yesterday',
    items: ['Phone Stand', 'Screen Protector x2'],
    total: 34.50,
  },
];

// Seed mock analytics for the last 7 days
function generateMockAnalytics() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    days.push({
      businessId: BUSINESS_ID,
      date: dateStr,
      totalSessions: Math.floor(Math.random() * 20) + 5,
      avgSentiment: (Math.random() * 0.8) - 0.2,
      avgDuration: Math.floor(Math.random() * 120) + 30,
      csatAvg: (Math.random() * 1.5) + 3.5,
      escalationRate: Math.random() * 0.15,
      topTopics: {
        order_inquiry: Math.floor(Math.random() * 10) + 3,
        refund_request: Math.floor(Math.random() * 5) + 1,
        shipping_question: Math.floor(Math.random() * 8) + 2,
        general_inquiry: Math.floor(Math.random() * 6) + 1,
        escalation_request: Math.floor(Math.random() * 3),
      },
      toolUsage: {
        search_faq: Math.floor(Math.random() * 15) + 5,
        check_order_status: Math.floor(Math.random() * 10) + 2,
        create_ticket: Math.floor(Math.random() * 4) + 1,
        escalate_to_human: Math.floor(Math.random() * 3),
      },
    });
  }
  return days;
}

// ─── Main seed function ────────────────────────────────────────────────────────

async function seed() {
  console.log('🌱 Seeding Firestore for AstraCX demo...\n');
  const batch = db.batch();

  // Business
  batch.set(db.collection('businesses').doc(BUSINESS_ID), business);
  console.log(`✅ Business: ${business.name}`);

  // FAQs
  for (const faq of faqs) {
    batch.set(db.collection(`businesses/${BUSINESS_ID}/faqs`).doc(faq.id), faq);
  }
  console.log(`✅ FAQs: ${faqs.length} items`);

  // Orders
  for (const order of mockOrders) {
    batch.set(db.collection('orders').doc(order.id), order);
  }
  console.log(`✅ Orders: ${mockOrders.length} mock orders`);

  await batch.commit();

  // Analytics (separate batches per day)
  const analyticsData = generateMockAnalytics();
  for (const day of analyticsData) {
    await db.collection(`analytics/${BUSINESS_ID}/daily`).doc(day.date).set(day);
  }
  console.log(`✅ Analytics: ${analyticsData.length} days of mock data`);

  console.log('\n🚀 Seed complete! Business ID: ' + BUSINESS_ID);
  console.log('   Set NEXT_PUBLIC_DEMO_BUSINESS_ID=' + BUSINESS_ID + ' in your .env.local');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
