import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

console.log('=== TALKMATE AI MODEL AUDIT & TEST ===');
console.log('Model ID:', process.env.CUSTOM_MODEL_ID);
console.log('HF API Key present:', Boolean(process.env.HUGGINGFACE_API_KEY));
console.log('Gemini API Key present:', Boolean(process.env.GEMINI_API_KEY));
console.log('Groq API Key present:', Boolean(process.env.GROQ_API_KEY));

const endpointUrl = `https://router.huggingface.co/hf-inference/models/${process.env.CUSTOM_MODEL_ID}`;
console.log('\n--- 1. Testing Hugging Face Inference Router Endpoint ---');
console.log('Endpoint:', endpointUrl);

try {
  const res = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY}`
    },
    body: JSON.stringify({
      inputs: 'You are TalkMate AI, a friendly English conversation partner.\nUser: "Hello! How are you?"\nTalkMate:',
      parameters: { max_new_tokens: 100, temperature: 0.3 }
    }),
    signal: AbortSignal.timeout(20000)
  });

  console.log('HF Response Status:', res.status, res.statusText);
  const data = await res.json();
  console.log('HF Response Data:', JSON.stringify(data, null, 2));
} catch (err) {
  console.log('HF Inference Error:', err.message);
}

console.log('\n--- 2. Testing Full aiCoach Service Execution ---');
try {
  const { chat } = await import('../src/services/aiCoach.js');
  
  const test1 = await chat('Hello, how are you?', [], 'general');
  console.log('\nTest 1 (General Mode):');
  console.log('  Conversational:', test1.conversational);

  const test2 = await chat('I goes to school yesterday and studyed hard', [], 'grammar');
  console.log('\nTest 2 (Grammar Mode):');
  console.log('  Conversational:', test2.conversational);
  console.log('  Feedback:', test2.feedback);
  console.log('  Scores:', test2.scores);

  const test3 = await chat('Can we switch to Hindi? Aaj office me bohot kaam tha.', [], 'general');
  console.log('\nTest 3 (Hinglish / Hindi Conversation):');
  console.log('  Conversational:', test3.conversational);

  const test4 = await chat('I am looking for a job as a Frontend Developer with React experience.', [], 'interview', 'Frontend Developer');
  console.log('\nTest 4 (Mock Interview Mode):');
  console.log('  Conversational:', test4.conversational);
} catch (err) {
  console.error('aiCoach Service Error:', err);
}
