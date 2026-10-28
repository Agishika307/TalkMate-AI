# 🤖 Fine-Tuning Your Custom TalkMate AI Model

This directory contains everything you need to fine-tune your own custom English Communication & Grammar Coaching model (**LLaMA-3.2-1B-Instruct**) using **Unsloth** and **LoRA**.

---

## 📁 Files Overview

- **[dataset.json](file:///d:/Ai%20Talk/model_training/dataset.json)**: High-quality conversational training pairs covering subject-verb agreement (`ram are ad` -> `Ram is sad`), verb tenses, idioms, interview confidence, and structured scoring.
- **[train_in_colab.ipynb](file:///d:/Ai%20Talk/model_training/train_in_colab.ipynb)**: Ready-to-run Jupyter notebook for Google Colab (Free T4 GPU).
- **[train_in_colab.py](file:///d:/Ai%20Talk/model_training/train_in_colab.py)**: Python version of the training pipeline.

---

## 🚀 Step-by-Step Guide to Train on Google Colab (Free GPU)

Training an LLM requires a GPU. Google Colab provides a **free NVIDIA T4 GPU** that will train this model in **3 to 5 minutes**.

### Step 1: Open Google Colab
1. Go to [Google Colab](https://colab.research.google.com/).
2. Click **File** -> **Upload notebook** and upload [`train_in_colab.ipynb`](file:///d:/Ai%20Talk/model_training/train_in_colab.ipynb).

### Step 2: Enable Free T4 GPU
1. In Colab, click **Runtime** -> **Change runtime type**.
2. Under **Hardware accelerator**, select **T4 GPU**.
3. Click **Save**.

### Step 3: Upload the Dataset
1. In the left sidebar of Google Colab, click the **Folder icon (Files)**.
2. Drag and drop [`dataset.json`](file:///d:/Ai%20Talk/model_training/dataset.json) into the file list.

### Step 4: Run the Training Cells
1. **Run Cell 1 (Install Unsloth)**: Installs high-speed training dependencies (`~1-2 minutes`).
2. **Run Cell 2 (Load Base Model)**: Loads `unsloth/Llama-3.2-1B-Instruct` in 4-bit and attaches LoRA adapters.
3. **Run Cell 3 (Format Data)**: Loads your coaching examples from `dataset.json`.
4. **Run Cell 4 (Train Model)**: Starts training for 50-60 steps (`~3-4 minutes`).
5. **Run Cell 5 (Test Inference)**: Tests the model in real time on a sample input like `"Why you doesn't call me yesterday?"`.

### Step 5: Upload Model to Hugging Face
In Step 6 of the notebook:
1. Get your Hugging Face write token:
   - Go to [Hugging Face Access Tokens](https://huggingface.co/settings/tokens).
   - Create a token with **Write** permissions.
2. Set your token:
   ```python
   HF_USERNAME = "Ishika307"
   HF_TOKEN = "hf_your_write_token_here"
   repo_id = f"{HF_USERNAME}/talkmate-ai-llama3-model"
   ```
3. Run the cell to push the merged model directly to your Hugging Face profile.

---

## ⚡ Connecting the Trained Model to TalkMate AI

Once your model is uploaded to Hugging Face:
1. In `backend/.env`, ensure:
   ```env
   HUGGINGFACE_API_KEY=hf_your_write_token_here
   CUSTOM_MODEL_ID=Ishika307/talkmate-ai-llama3-model
   ```
2. Your backend (`backend/src/services/aiCoach.js`) will automatically route conversation queries to your custom fine-tuned model first!

> **Pro-Tip for Fast Production:**
> If you also want instant, zero-latency inference for public demos, get a free API key from [Google AI Studio](https://aistudio.google.com/) (`GEMINI_API_KEY`) or [Groq](https://console.groq.com/) (`GROQ_API_KEY`) and paste it in `backend/.env`.
