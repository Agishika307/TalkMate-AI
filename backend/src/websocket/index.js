import { WebSocketServer } from 'ws';
import { chat } from '../services/aiCoach.js';

export function setupWebSocket(server) {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    console.log('[WS] Client connected:', req.socket.remoteAddress);
    const sessionHistory = [];

    ws.send(JSON.stringify({
      type: 'connected',
      message: "Connected to TalkMate AI real-time coach!",
    }));

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.type === 'chat') {
          const { content, mode = 'general', role = null } = msg;
          if (!content) return;

          // Add user message to history
          sessionHistory.push({ role: 'user', content });

          // Get AI response
          const result = await chat(content, sessionHistory, mode, role);

          // Add AI reply to history
          sessionHistory.push({ role: 'ai', content: result.conversational });

          ws.send(JSON.stringify({
            type: 'reply',
            content: result.conversational,
            feedback: result.feedback,
            scores: result.scores,
          }));
        }

        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }

      } catch (err) {
        console.error('[WS] Error:', err.message);
        ws.send(JSON.stringify({ type: 'error', message: 'Something went wrong. Please try again.' }));
      }
    });

    ws.on('close', () => console.log('[WS] Client disconnected'));
    ws.on('error', (err) => console.error('[WS] Socket error:', err.message));
  });

  console.log('✅ WebSocket server ready at ws://localhost:<PORT>/ws');
  return wss;
}
