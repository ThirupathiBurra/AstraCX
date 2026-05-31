import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

async function verify() {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log('API Key Loaded:', !!apiKey);
  
  if (!apiKey) {
    console.log('Connection Successful: NO');
    return;
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const modelName = 'gemini-2.0-flash';
  const model = genAI.getGenerativeModel({ model: modelName });

  try {
    const result = await model.generateContent('Say hello world.');
    const response = result.response.text();
    console.log('Connection Successful: YES');
    console.log(`Model Used: ${modelName}`);
    console.log(`Sample Response: ${response}`);
  } catch (err: any) {
    console.log('Connection Successful: NO');
    console.error('Error Details:', err.message);
  }
}

verify().catch(console.error);
