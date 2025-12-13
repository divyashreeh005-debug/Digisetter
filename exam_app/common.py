

from pymongo import MongoClient
from .utils import sanitize
import json
import re

# MongoDB setup
client = MongoClient("mongodb://localhost:27017/")
db = client["exam_paper_db"]
collection = db["questions"]
pdf_collection = db["pdfs"]
docx_collection = db["docx_files"]

# Bloom level classifier
def classify_bloom_level(question_text):
    if any(keyword in question_text.lower() for keyword in ["define", "list", "name"]):
        return "Remember"
    elif any(keyword in question_text.lower() for keyword in ["explain", "describe", "summarize"]):
        return "Understand"
    elif any(keyword in question_text.lower() for keyword in ["apply", "solve", "use"]):
        return "Apply"
    elif any(keyword in question_text.lower() for keyword in ["analyze", "compare", "contrast"]):
        return "Analyze"
    elif any(keyword in question_text.lower() for keyword in ["evaluate", "justify"]):
        return "Evaluate"
    elif any(keyword in question_text.lower() for keyword in ["create", "design", "develop"]):
        return "Create"
    else:
        return "Understand"

# Parse MCQ responses
def parse_mcq_response(response_text):
    try:
        data = json.loads(response_text)
        return data if isinstance(data, list) else []
    except Exception:
        return []

def clean_and_parse_json(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    try:
        match = re.search(r"\[.*\]", text, re.DOTALL)
        if match:
            json_str = match.group(0)
            return json.loads(json_str)
        else:
            raise ValueError("No JSON array found in text.")
    except Exception as e:
        raise ValueError(f"Failed to parse MCQ JSON: {e}")

def clean_question_text(text):
    return re.sub(r'^\d+(\.\d+)*\s*', '', text.strip())

def clean_marks_suffix(text):
    return re.sub(r'\(?\d+\s?(marks?|M)\)?', '', text, flags=re.IGNORECASE).strip()

def parse_clean_questions(raw_text, default_marks=5):
    blocks = [b.strip() for b in raw_text.strip().split("\n\n") if b.strip()]
    questions = []
    for block in blocks:
        qtext = re.sub(r"(?i)[*#>\-]+|question[:\-\s]*|answer[:\-\s]*|bloom.*|difficulty.*", "", block)
        qtext = re.sub(r"\n", " ", qtext).strip()
        qtext = clean_question_text(qtext)
        qtext = clean_marks_suffix(qtext)
        if qtext:
            questions.append({
                "question_text": sanitize(qtext),
                "marks": default_marks,
                "used_in_paper": False,
                "source": "mistral-local"
            })
    return questions

def parse_mcq_blocks(text):
    lines = text.strip().splitlines()
    questions = []
    current = {"question": None, "options": []}

    for line in lines:
        line = line.strip()
        if not line:
            continue

        # Detect question line
        if line.lower().startswith("question:"):
            if current["question"] and len(current["options"]) == 4:
                questions.append({
                    "question_text": clean_marks_suffix(current["question"]),
                    "options": current["options"]
                })
            current = {"question": line.replace("Question:", "").strip(), "options": []}
        elif re.match(r"^[A-Da-d][).:-]?\s", line):
            # Matches A. B) C: etc.
            opt = re.sub(r"^[A-Da-d][).:-]?\s*", "", line).strip()
            current["options"].append(opt)

    # Catch last one
    if current["question"] and len(current["options"]) == 4:
        questions.append({
            "question_text": clean_marks_suffix(current["question"]),
            "options": current["options"]
        })

    return questions
