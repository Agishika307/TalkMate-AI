# TalkMate AI 🤖🎙️

### Your Personal AI Communication Coach

**TalkMate AI** is an AI-powered communication learning platform designed to help users improve their English speaking skills, practice real-world conversations, prepare for interviews, learn vocabulary, and build confidence through interactive AI coaching.

Practice English, receive personalized feedback, and track your communication progress — all in one place.

---

## 🚀 Key Features

- 🎙️ **AI Voice Conversations** — Practice English through interactive voice and text conversations.
- 🧠 **Custom Fine-Tuned AI Coach** — Powered by our custom fine-tuned **LLaMA 3.2 (1B Instruct)** model hosted on Hugging Face.
- 💼 **Mock Interviews** — Prepare for technical and professional interviews with AI-generated questions and feedback.
- 🎭 **Roleplay Practice** — Practice real-life scenarios such as ordering at a café, travelling, and attending job interviews.
- 📝 **Grammar & Fluency Coach** — Instant error diagnosis, "better version" suggestions, and multi-metric scoring (Grammar, Fluency, Vocabulary).
- 🗣️ **Pronunciation Practice** — Improve speaking through browser-based speech recognition and practice feedback.
- 📚 **Vocabulary Builder** — Save new words with Hindi meanings, examples, and learning progress.
- 📊 **Progress Dashboard** — Track practice sessions, experience points (XP), streaks, and learning statistics.
- 🏆 **Leaderboard and Achievements** — Encourage consistent practice through gamification.
- ⚡ **Daily Challenges** — Build a regular English-speaking habit.
- 🔐 **User Authentication** — Email/Password registration and Google OAuth sign-in.
- 🌙 **Modern Glassmorphic UI** — Sleek dark-mode aesthetic with responsive animations.

---

## 🛠️ Tech Stack

### Frontend
- **React 19** — Component-based user interface.
- **Vite** — Fast frontend build tool and dev server.
- **CSS3 / Vanilla CSS** — Premium glassmorphism design and micro-animations.
- **Web Speech API** — Browser-based speech recognition and text-to-speech.
- **Lucide React** — Modern icons.
- **Canvas Confetti** — Interactive gamification reward effects.

### Backend
- **Node.js** — JavaScript runtime.
- **Express.js 4** — REST API framework.
- **PostgreSQL** — Relational database.
- **node-postgres (`pg`)** — PostgreSQL connectivity.
- **WebSocket (`ws`)** — Real-time, two-way conversational streaming.
- **JWT & bcryptjs** — Secure authentication and session management.
- **dotenv** — Environment configuration.

### AI Engine & Model Architecture
- **Custom Fine-Tuned LLaMA 3.2 (1B Instruct)** — Trained with Unsloth & LoRA on Google Colab T4 GPU and hosted on [Hugging Face (`Ishika307/talkmate-ai-llama3-model`)](https://huggingface.co/Ishika307/talkmate-ai-llama3-model).
- **Google Gemini 2.0 Flash API** — High-speed conversational coaching.
- **Groq LLaMA 3.3 API** — Ultra-low latency fallback provider.
- **Smart Linguistic Engine** — Zero-dependency fallback ensuring 100% uptime even offline.

### Deployment
- **Frontend:** Vercel
- **Backend:** Railway / Render
- **Database:** Supabase PostgreSQL / Local Postgres
- **Containerization:** Docker & Docker Compose

---

## 📂 Project Structure

```text
TalkMate-AI/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.js
│   │   │   └── linguisticEngine.js
│   │   ├── components/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── AuthModal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── VoiceOrb.jsx
│   │   │   ├── VoiceConversation.jsx
│   │   │   ├── MockInterview.jsx
│   │   │   ├── VocabularyNotebook.jsx
│   │   │   ├── ProgressDashboard.jsx
│   │   │   └── FeedbackCard.jsx
│   │   ├── App.jsx
│   │   └── index.css
│   ├── vite.config.js
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── index.js
│   │   ├── db/
│   │   │   ├── index.js
│   │   │   └── migrations/
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── conversation.js
│   │   │   ├── vocabulary.js
│   │   │   ├── interview.js
│   │   │   ├── progress.js
│   │   │   └── user.js
│   │   ├── services/
│   │   │   ├── aiCoach.js          # Multi-provider AI orchestrator
│   │   │   ├── conversation.js
│   │   │   ├── vocabulary.js
│   │   │   ├── interview.js
│   │   │   └── user.js
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   └── websocket/
│   │       └── index.js
│   ├── .env.example
│   └── package.json
│
├── model_training/                  # 🧠 AI Fine-Tuning Pipeline
│   ├── dataset.json                 # Curated coaching & grammar dataset
│   ├── train_in_colab.ipynb         # 1-Click Google Colab T4 GPU notebook
│   └── train_in_colab.py            # Standalone training script
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🧠 Custom AI Model Fine-Tuning

TalkMate AI includes its own dedicated training pipeline located in [`model_training/`](file:///d:/Ai%20Talk/model_training/):

1. **Base Model:** Meta LLaMA 3.2 1B Instruct (4-bit quantized).
2. **Technique:** Parameter-Efficient Fine-Tuning (PEFT) using **LoRA** ($r=16, \alpha=16$) powered by **Unsloth**.
3. **Training Hardware:** Google Colab Free Tier (NVIDIA Tesla T4 16GB VRAM GPU).
4. **Dataset:** Prompt-completion pairs curated for interactive English mentoring, grammar correction, and CEFR-aligned scoring.
5. **Model Registry:** Live on Hugging Face:
   👉 **[Ishika307/talkmate-ai-llama3-model](https://huggingface.co/Ishika307/talkmate-ai-llama3-model)**

---

## ⚙️ Getting Started

### Prerequisites

Install the following before running the project:
- **Node.js** (v18+ or v20+ LTS recommended)
- **npm** or **pnpm**
- **PostgreSQL** locally or a cloud database (e.g. Supabase)
- **Hugging Face / Gemini / Groq API Keys**

### 1. Clone the Repository

```bash
git clone https://github.com/Agishika307/TalkMate-AI.git
cd TalkMate-AI
```

### 2. Configure Environment Variables

Create `.env` in the `backend/` directory:

```bash
cd backend
```

```env
PORT=8000
NODE_ENV=development
JWT_SECRET=your_jwt_secret_key
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/speakintel

# AI Model Keys
HUGGINGFACE_API_KEY=your_huggingface_write_token
CUSTOM_MODEL_ID=Ishika307/talkmate-ai-llama3-model
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key

CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Install Dependencies & Start Backend

```bash
npm install
npm run dev
```

The backend server will run on:
```text
http://localhost:8000
```

### 4. Start the Frontend

Open a new terminal window:

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL (e.g., `http://localhost:5173` or `http://localhost:3000`).

---

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate and obtain JWT token |
| POST | `/api/conversation/start` | Initialize conversational session |
| POST | `/api/conversation/:id/message` | Submit user message & receive AI coaching feedback |
| POST | `/api/conversation/:id/end` | End session and calculate progress XP |
| GET | `/api/vocabulary/notebook` | Retrieve user's vocabulary notebook |
| POST | `/api/vocabulary/save/:word` | Save a new vocabulary word with Hindi meaning |
| DELETE | `/api/vocabulary/:wordId` | Delete a saved vocabulary word |
| PATCH | `/api/vocabulary/:wordId/master` | Toggle word mastery status |
| GET | `/api/interview/questions` | Retrieve role-specific mock interview questions |
| POST | `/api/interview/evaluate` | Evaluate interview response & provide scoring |
| GET | `/api/progress/:userId` | Retrieve XP, streaks, and analytics |
| GET | `/api/health` | Backend health check |

---

## 🐳 Docker Deployment

To launch the entire stack using Docker:

```bash
docker compose up --build
```

---

## 📄 License

This project is licensed under the **MIT License**.

---

<p align="center">
  <b>TalkMate AI — Practice. Improve. Communicate with Confidence. 🚀</b>
</p>
