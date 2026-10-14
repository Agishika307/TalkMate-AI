import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import http from 'http';
import { initDb } from './db/index.js';
import { setupWebSocket } from './websocket/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import conversationRouter from './routes/conversation.js';
import vocabularyRouter from './routes/vocabulary.js';
import interviewRouter from './routes/interview.js';
import progressRouter from './routes/progress.js';
import userRouter from './routes/user.js';

const app = express();
const PORT = process.env.PORT || 8000;

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map(o => o.trim());
app.use(cors({
  origin: (origin, cb) => {
    // Allow non-browser requests (Postman, curl, server-to-server)
    if (!origin) return cb(null, true);
    // In development, allow localhost and local network origins
    if (process.env.NODE_ENV !== 'production') return cb(null, true);
    if (allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(morgan('dev'));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         authRouter);
app.use('/api/conversation', conversationRouter);
app.use('/api/vocabulary',   vocabularyRouter);
app.use('/api/interview',    interviewRouter);
app.use('/api/progress',     progressRouter);
app.use('/api/user',         userRouter);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'OK', service: 'TalkMate AI Backend', version: '2.0.0', timestamp: new Date().toISOString() })
);

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }));

// ─── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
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
    console.error('❌ Failed to start:', err.message);
    process.exit(1);
  });
