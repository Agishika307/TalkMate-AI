import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { initDb, getDb } from './db/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import conversationRouter from './routes/conversation.js';
import vocabularyRouter from './routes/vocabulary.js';
import interviewRouter from './routes/interview.js';
import progressRouter from './routes/progress.js';
import userRouter from './routes/user.js';

const app = express();

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
      if (!origin) return cb(null, true);

      // Allow localhost and local loopback on any port
      if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return cb(null, true);
      }

      // Allow all Vercel deployment preview and production domains (*.vercel.app)
      try {
        const hostname = new URL(origin).hostname;
        if (hostname.endsWith('.vercel.app')) {
          return cb(null, true);
        }
      } catch {}

      // Check explicitly configured origins
      if (allowedOrigins.includes(origin)) {
        return cb(null, true);
      }

      // Non-production fallback
      if (process.env.NODE_ENV !== 'production') {
        return cb(null, true);
      }

      cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ─── Lazy Database Initialization for Serverless & Containers ─────────────────
let dbInitPromise = null;
app.use(async (req, res, next) => {
  // Allow health and base info checks to return immediately without waiting on DB
  if (req.path === '/api/health' || req.path === '/api' || req.path === '/health') {
    return next();
  }

  if (process.env.DATABASE_URL) {
    if (!dbInitPromise) {
      dbInitPromise = initDb().catch((err) => {
        console.error('[DB] Auto-initialization warning:', err.message);
        dbInitPromise = null; // Allow retry on subsequent requests
      });
    }
    try {
      await dbInitPromise;
    } catch {
      // Handled in individual controllers if DB call fails
    }
  }
  next();
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/conversation', conversationRouter);
app.use('/api/vocabulary', vocabularyRouter);
app.use('/api/interview', interviewRouter);
app.use('/api/progress', progressRouter);
app.use('/api/user', userRouter);

// ─── Stateless Direct AI Chat ─────────────────────────────────────────────────
app.post('/api/chat', async (req, res, next) => {
  try {
    const { message, content, history = [], mode = 'general', role = null, level = 'intermediate' } = req.body;
    const userText = message || content;
    if (!userText) return res.status(400).json({ error: 'message or content is required' });
    const { chat } = await import('./services/aiCoach.js');
    const result = await chat(userText, history, mode, role, level);
    res.json({
      role: 'ai',
      content: result.conversational,
      conversational: result.conversational,
      feedback: result.feedback,
      scores: result.scores,
      fullResponse: result.fullResponse,
    });
  } catch (err) { next(err); }
});

// ─── Root & Health Check Endpoints ───────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  if (process.env.DATABASE_URL) {
    try {
      const db = getDb();
      await db.query('SELECT 1');
      dbStatus = 'connected';
    } catch {
      dbStatus = 'unreachable';
    }
  } else {
    dbStatus = 'not_configured';
  }

  res.json({
    status: 'OK',
    service: 'TalkMate AI Backend',
    version: '2.0.0',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'TalkMate AI API',
    version: '2.0.0',
    endpoints: [
      '/api/health',
      '/api/auth',
      '/api/conversation',
      '/api/vocabulary',
      '/api/interview',
      '/api/progress',
      '/api/user',
    ],
  });
});

// ─── 404 Handler for API Routes ───────────────────────────────────────────────
app.use('/api/*', (_req, res) => res.status(404).json({ error: 'API route not found' }));

// ─── Error Handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
