import 'dotenv/config';
import http from 'http';
import app from './app.js';
import { initDb } from './db/index.js';
import { setupWebSocket } from './websocket/index.js';

const PORT = process.env.PORT || 8000;

// ─── Start Standalone HTTP & Persistent WebSocket Server ──────────────────────
const server = http.createServer(app);
setupWebSocket(server);

initDb()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`\n🚀 TalkMate AI backend running at http://localhost:${PORT}`);
      console.log(`🔌 WebSocket available at  ws://localhost:${PORT}/ws`);
      console.log(`❤️  Health check at         http://localhost:${PORT}/api/health\n`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to start database:', err.message);
    // Still listen on port so health check and offline responses work
    server.listen(PORT, () => {
      console.log(`⚠️  Backend running without active DB connection on port ${PORT}`);
    });
  });

export { app, server };
