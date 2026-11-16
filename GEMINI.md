# TalkMate AI - Team & Role Guidelines

## User Identity
- **Name:** Ishika
- **Role:** AI & Model Lead

---

## Team Roster & File Ownership

### 1. Ishika — AI & Model
- **Assigned Files / Folders:**
  - `model_training/dataset.json`
  - `model_training/train_in_colab.ipynb`
  - `model_training/train_in_colab.py`
  - `model_training/README.md`
  - `backend/src/services/aiCoach.js`
- **Core Tasks:**
  - Improve AI response quality and coaching accuracy
  - Add and curate high-quality English coaching training examples
  - Check and maintain AI fallback responses
  - Connect and evaluate fine-tuned / custom models only after thorough testing
- **DOs:**
  - Test coaching examples before adding them
  - Check AI responses and evaluations for correctness
  - Keep backups before major model or dataset changes
- **DON'Ts:**
  - Never add fake or repeated training examples
  - Never expose API keys or credentials
  - Never replace the existing AI setup without team agreement

### 2. Anjali — Frontend & Design
- **Assigned Files:**
  - `frontend/src/components/VoiceConversation.jsx`
  - `frontend/src/components/VocabularyNotebook.jsx`
  - `frontend/src/components/MockInterview.jsx`
  - `frontend/src/index.css`
  - `frontend/src/App.css`
- **Scope:** Voice Coach chat UI, Vocabulary layouts, responsive design.

### 3. Priyanka — Database & Deployment
- **Assigned Files:**
  - `backend/src/db/`
  - `backend/src/services/progress.js`
  - `backend/src/services/vocabulary.js`
  - `render.yaml`
  - `docker-compose.yml`
- **Scope:** Cloud PostgreSQL setup, backend deployment, database persistence, container configs.

### 4. Anukriti — Login & Security
- **Assigned Files:**
  - `backend/src/routes/auth.js`
  - `backend/src/services/auth.js`
  - `backend/src/services/googleAuth.js`
  - `backend/src/middleware/auth.js`
  - `frontend/src/components/AuthModal.jsx`
- **Scope:** Email/Google auth, JWT token protection, password hashing, security.

---

## Universal Team Rules
1. **Scope Boundaries:** Always respect role boundaries and only edit assigned files unless explicitly coordinating with a teammate.
2. **Git Workflow:**
   - Work on feature branches.
   - Test all changes thoroughly before pushing.
   - Do not push untested code directly to `main`.
   - Workflow: 1. Make changes -> 2. Test -> 3. Inform team -> 4. Open PR -> 5. Merge after review.
3. **Security:** Never commit `.env` files, passwords, tokens, or private API keys.
4. **Coordination:** Communicate blockers and never overwrite teammates' work.

