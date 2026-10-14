# TalkMate AI 🤖🎙️

### Your Personal AI Communication Coach

**TalkMate AI** is an AI-powered communication learning platform designed to help users improve their English speaking skills, practice real-world conversations, prepare for interviews, learn vocabulary, and build confidence through interactive AI coaching.

Practice English, receive personalized feedback, and track your communication progress — all in one place.

---

## 🚀 Key Features

- 🎙️ **AI Voice Conversations** — Practice English through interactive voice and text conversations.
- 💼 **Mock Interviews** — Prepare for technical and professional interviews with AI-generated questions and feedback.
- 🎭 **Roleplay Practice** — Practice real-life scenarios such as ordering at a café, travelling, and attending job interviews.
- 📝 **Grammar Coach** — Identify grammatical mistakes and learn from AI-generated corrections.
- 🗣️ **Pronunciation Practice** — Improve speaking through browser-based speech recognition and practice feedback.
- 📚 **Vocabulary Builder** — Save new words with Hindi meanings, examples, and learning progress.
- 📊 **Progress Dashboard** — Track practice sessions, experience points (XP), streaks, and learning statistics.
- 🏆 **Leaderboard and Achievements** — Encourage consistent practice through gamification.
- ⚡ **Daily Challenges** — Build a regular English-speaking habit.
- 🔐 **User Authentication** — Register, log in, and access user-specific features.
- 🌙 **Dark Mode UI** — Enjoy a modern interface with glassmorphism styling.

---

## 🛠️ Tech Stack

### Frontend
- **React 19** — Component-based user interface.
- **Vite** — Frontend development and build tool.
- **CSS3** — Responsive styling and glassmorphism design.
- **Web Speech API** — Browser-based speech recognition and text-to-speech.
- **Lucide React** — Icons.
- **Canvas Confetti** — Gamification effects.

### Backend
- **Node.js** — JavaScript runtime.
- **Express.js 4** — REST API framework.
- **PostgreSQL** — Relational database.
- **node-postgres (`pg`)** — PostgreSQL connectivity.
- **WebSocket (`ws`)** — Real-time, two-way communication.
- **dotenv** — Environment variable configuration.
- **CORS** — Cross-origin request configuration.
- **Morgan** — HTTP request logging.

### AI Integration
- **Google Gemini API** — AI-powered conversations, grammar feedback, and interview evaluation.
- **Groq API** — Optional alternative AI provider using a supported language model.
- **Web Speech API** — Browser-side speech recognition and speech synthesis.

> AI model availability can change. Configure a currently supported model for the provider you use.

### Deployment
- **Frontend:** Vercel
- **Backend:** Railway
- **Database:** Supabase PostgreSQL
- **Containerization:** Docker and Docker Compose

---

## 📂 Project Structure

```text
TalkMate-AI/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js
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
│   │   │   └── index.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── conversation.js
│   │   │   ├── vocabulary.js
│   │   │   ├── interview.js
│   │   │   ├── progress.js
│   │   │   └── user.js
│   │   ├── services/
│   │   │   ├── aiCoach.js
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
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

Install the following before running the project:

- Node.js 24 LTS, or another supported version compatible with the dependencies.
- npm.
- PostgreSQL locally or a Supabase PostgreSQL database.
- A Google Gemini API key or Groq API key.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/TalkMate-AI.git
cd TalkMate-AI
```

Replace `YOUR-USERNAME` with your GitHub username and use your actual repository URL.

### 2. Configure Environment Variables

Create a `.env` file in the backend directory using the example file:

```bash
cd backend
```

```bash
npm install
```

Copy `.env.example` to `.env`, then configure the required values.

Example backend environment variables:

```env
PORT=8000
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
CORS_ORIGINS=http://localhost:3000
```

Use the variable names expected by your actual backend code. Keep API keys and database credentials private. Never commit your `.env` file to GitHub.

### 3. Set Up the Database

Create a PostgreSQL database or configure a Supabase project.

Update `DATABASE_URL` with the appropriate connection string.

Ensure the required tables are created before using database-dependent features. If the application initializes tables automatically, verify that the initialization code works correctly.

### 4. Start the Backend

From the `backend` directory, run:

```bash
npm run dev
```

The backend should start at:

```text
http://localhost:8000
```

Ensure that your `package.json` defines the `dev` script and that the application starts successfully.

### 5. Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite. If your Vite configuration uses port `3000`, the application will be available at:

```text
http://localhost:3000
```

Configure the frontend API base URL to point to your backend.

---

## 🔌 API Endpoints

The following endpoints describe the planned API structure. Verify them against the implemented Express routes before publishing.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/conversation/start` | Start a conversation |
| POST | `/api/conversation/:id/message` | Submit a message and receive AI feedback |
| POST | `/api/conversation/:id/end` | End a session and update progress |
| GET | `/api/vocabulary/notebook` | Retrieve saved vocabulary |
| POST | `/api/vocabulary/save/:word` | Save a vocabulary word |
| GET | `/api/vocabulary/analyze/:word` | Retrieve word analysis |
| DELETE | `/api/vocabulary/:wordId` | Delete a saved word |
| PATCH | `/api/vocabulary/:wordId/master` | Update mastery status |
| GET | `/api/interview/questions` | Retrieve interview questions |
| POST | `/api/interview/evaluate` | Evaluate an interview answer |
| GET | `/api/progress/:userId` | Retrieve learning statistics |
| GET | `/api/user/:userId` | Retrieve user profile |
| GET | `/api/health` | Check backend health |

---

## 🧠 How It Works

1. The user interacts with the React frontend.
2. Speech input is captured using browser-supported speech recognition when available.
3. The frontend sends conversation messages to the Express backend through REST APIs or WebSocket connections.
4. The backend processes requests and communicates with the configured AI provider.
5. The AI generates conversational responses, grammar corrections, or interview feedback.
6. PostgreSQL stores relevant user information, vocabulary, sessions, and progress.
7. The frontend presents responses and progress information to the user.

Actual voice streaming, pronunciation scoring, and real-time response behavior depend on the implemented speech-processing and AI integration.

---

## 🚀 Deployment

### Frontend — Vercel

1. Push the frontend code to GitHub.
2. Import the repository into Vercel.
3. Set the frontend root directory to `frontend`.
4. Configure the production API URL.
5. Deploy the application.

### Backend — Railway

1. Connect the repository to Railway.
2. Set the backend root directory or configure the appropriate build and start commands.
3. Add the required environment variables.
4. Configure the production frontend origin in `CORS_ORIGINS`.
5. Deploy and verify the health endpoint.

### Database — Supabase

1. Create a Supabase project.
2. Obtain the appropriate PostgreSQL connection string.
3. Configure `DATABASE_URL` in the backend environment.
4. Apply the required database schema or migrations.
5. Verify database connectivity and permissions.

**Important:** Do not expose database credentials or AI API keys in frontend environment variables.

---

## 🐳 Docker

If your `docker-compose.yml` is configured for the frontend, backend, and database, start the application using:

```bash
docker compose up --build
```

Check the container logs if a service fails to start. Configure environment variables and database readiness checks as required.

---

## 🔒 Security Considerations

- Store secrets in environment variables.
- Validate and sanitize incoming API data.
- Use secure password hashing for authentication.
- Protect user-specific routes with authentication and authorization.
- Restrict CORS to trusted frontend origins.
- Use HTTPS in production.
- Avoid logging passwords, API keys, or sensitive user information.

---

## 🔮 Future Scope

- Advanced pronunciation assessment.
- Personalized English-learning plans.
- Additional languages and regional language support.
- Improved speech analysis and fluency evaluation.
- More interview categories and roleplay scenarios.
- Detailed performance reports and learning recommendations.

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

---

**TalkMate AI — Practice. Improve. Communicate with Confidence.**
