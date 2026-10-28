import csv
import json
import ast

def process_curriculum_data():
    csv_path = "d:/Ai Talk/model_training/curriculum_dataset.csv"
    rows = []
    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for r in reader:
            rows.append(r)

    print(f"Loaded {len(rows)} rows from curriculum_dataset.csv")

    targets = {}
    lesson_types = {}
    difficulties = {}
    instructions = []

    for row in rows:
        t = row.get("target", "").strip()
        ltype = row.get("lesson_type", "").strip()
        diff = row.get("difficulty_level", "").strip()
        ltext = row.get("lesson_text", "").strip()
        kw_raw = row.get("keywords", "").strip()

        targets[t] = targets.get(t, 0) + 1
        lesson_types[ltype] = lesson_types.get(ltype, 0) + 1
        difficulties[diff] = difficulties.get(diff, 0) + 1

        try:
            kw = ast.literal_eval(kw_raw)
            kw_str = ", ".join(kw) if isinstance(kw, list) else kw_raw
        except Exception:
            kw_str = kw_raw

        is_recommended = t == "1"

        if is_recommended:
            prompt = f"Recommend an engaging {diff}-level {ltype} lesson focusing on {kw_str}."
            output = (
                f"Here is an optimal {diff}-level lesson for {ltype}:\n"
                f"📌 **Lesson Activity:** {ltext}\n"
                f"🎯 **Key Focus Concepts:** {kw_str}\n"
                f"💡 **Coach Tip:** Start with practical examples, practice speaking aloud or writing complete sentences, and track your accuracy scores!"
            )
        else:
            prompt = f"Evaluate whether a {diff}-level lesson on {kw_str} ({ltext}) is suitable for a learner starting in {ltype}."
            output = (
                f"Based on the difficulty curve for {diff} {ltype}, {ltext} focusing on {kw_str} is currently challenging or not recommended as an immediate prerequisite. "
                f"I suggest beginning with foundational {ltype} concepts before advancing to this module."
            )

        instructions.append({
            "instruction": "You are TalkMate AI, an expert English curriculum advisor and speech coach. Recommend and structure personalized lessons for learners based on their target level and focus topics.",
            "input": prompt,
            "output": output
        })

    print(f"Target distribution: {targets}")
    print(f"Lesson types: {lesson_types}")
    print(f"Difficulty levels: {difficulties}")

    out_json = "d:/Ai Talk/model_training/curriculum_instructions.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(instructions, f, indent=2)

    print(f"Successfully generated {len(instructions)} instruction samples in: {out_json}")

if __name__ == "__main__":
    process_curriculum_data()
