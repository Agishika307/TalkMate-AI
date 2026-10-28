# ==============================================================================
# TalkMate AI - Model Fine-Tuning Script for Google Colab (Free T4 GPU)
# Model: LLaMA-3.2-1B-Instruct fine-tuned for English Coaching & Feedback
# ==============================================================================

# Step 1: Install Unsloth and Dependencies (Run this in Google Colab)
# In Colab notebook, run:
# !pip install "unsloth[colab-new] @ git+https://github.com/unslothai/unsloth.git"
# !pip install --no-deps "xformers<0.0.29" "trl<0.9.0" peft accelerate bitsandbytes

import os
import torch
from unsloth import FastLanguageModel
from datasets import load_dataset
from trl import SFTTrainer
from transformers import TrainingArguments

# ------------------------------------------------------------------------------
# 1. Configuration
# ------------------------------------------------------------------------------
max_seq_length = 1024
dtype = None # Auto detection (Float16 for T4)
load_in_4bit = True # 4bit quantization saves memory and runs fast

# We use the open, un-gated Unsloth 1B LLaMA-3.2 model
model_name = "unsloth/Llama-3.2-1B-Instruct"

print(f"Loading base model: {model_name}...")
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name = model_name,
    max_seq_length = max_seq_length,
    dtype = dtype,
    load_in_4bit = load_in_4bit,
)

# ------------------------------------------------------------------------------
# 2. Add LoRA Adapters (Fine-Tuning parameters)
# ------------------------------------------------------------------------------
model = FastLanguageModel.get_peft_model(
    model,
    r = 16,
    target_modules = ["q_proj", "k_proj", "v_proj", "o_proj",
                      "gate_proj", "up_proj", "down_proj"],
    lora_alpha = 16,
    lora_dropout = 0, # Optimized = 0
    bias = "none",
    use_gradient_checkpointing = "unsloth",
    random_state = 3407,
)

# ------------------------------------------------------------------------------
# 3. Training Dataset (TalkMate AI Coaching Data)
# ------------------------------------------------------------------------------
# If you uploaded dataset.json to Colab:
import json
with open("dataset.json", "r", encoding="utf-8") as f:
    training_data = json.load(f)

# Format into LLaMA-3.2 Chat Template
def format_prompts(data):
    formatted_texts = []
    for item in data:
        conversation = [
            {"role": "system", "content": item["instruction"]},
            {"role": "user", "content": item["input"]},
            {"role": "assistant", "content": item["output"]}
        ]
        text = tokenizer.apply_chat_template(conversation, tokenize=False, add_generation_prompt=False)
        formatted_texts.append(text)
    return formatted_texts

from datasets import Dataset
dataset = Dataset.from_dict({"text": format_prompts(training_data)})

print(f"Loaded {len(dataset)} coaching examples for training.")

# ------------------------------------------------------------------------------
# 4. Train the Model
# ------------------------------------------------------------------------------
trainer = SFTTrainer(
    model = model,
    tokenizer = tokenizer,
    train_dataset = dataset,
    dataset_text_field = "text",
    max_seq_length = max_seq_length,
    dataset_num_proc = 2,
    packing = False,
    args = TrainingArguments(
        per_device_train_batch_size = 2,
        gradient_accumulation_steps = 4,
        warmup_steps = 5,
        max_steps = 60, # 60 steps takes ~3-5 minutes on Colab T4
        learning_rate = 2e-4,
        fp16 = not torch.cuda.is_bf16_supported(),
        bf16 = torch.cuda.is_bf16_supported(),
        logging_steps = 10,
        optim = "adamw_8bit",
        weight_decay = 0.01,
        lr_scheduler_type = "linear",
        seed = 3407,
        output_dir = "outputs",
    ),
)

print("Starting training on Google Colab GPU...")
trainer_stats = trainer.train()
print("Training completed successfully!")

# ------------------------------------------------------------------------------
# 5. Push Trained Model to Hugging Face
# ------------------------------------------------------------------------------
# Matches CUSTOM_MODEL_ID in backend/.env
hf_repo_name = os.environ.get("HF_REPO", "Ishika307/talkmate-ai-llama3-model")
hf_token = os.environ.get("HF_TOKEN", "YOUR_HF_WRITE_TOKEN")

print(f"Uploading merged 16-bit model to Hugging Face: {hf_repo_name}...")
model.push_to_hub_merged(
    hf_repo_name,
    tokenizer,
    save_method = "merged_16bit",
    token = hf_token
)
print(f"All done! Full merged model is live at: https://huggingface.co/{hf_repo_name}")

# (Optional) Export to GGUF format for instant local inference in Ollama:
# model.push_to_hub_gguf(hf_repo_name, tokenizer, quantization_method = "q4_k_m", token = hf_token)
