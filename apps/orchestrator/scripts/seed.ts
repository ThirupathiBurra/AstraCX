import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import 'dotenv/config';

// Initialize Firebase
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON!);
initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

async function seed() {
  console.log('Seeding demo business...');
  await db.collection('businesses').doc('demo-shopbot').set({
    name: 'ShopBot AI',
    persona: {
      name: 'Alex',
      tone: 'helpful and friendly'
    },
    enabledTools: ['search_faq', 'create_ticket', 'check_order_status'],
    systemPromptOverride: ''
  });
  console.log('Demo business seeded successfully!');
}

seed().catch(console.error);
