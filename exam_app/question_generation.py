import re
import json
import os

from bson import ObjectId
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.conf import settings
from .utils import sanitize, is_valid_question, extract_clean_questions
from .common import collection, classify_bloom_level, parse_mcq_blocks
from .mcq_pdf_generator import generate_mcq_pdf
from .pdf_generator import generate_pdf_bmscw
from .llm_client import call_chatgpt
from .models import GPTQuestions
from datetime import datetime
from .views import clean_marks_suffix



def prefix_options(options):
    prefix = ['A. ', 'B. ', 'C. ', 'D. ']
    return [f"{p}{o}" for p, o in zip(prefix, options)]


def distribute_questions_by_marks_and_difficulty(marks_distribution=None, overall_difficulty='medium'):
    plan = []
    mark_levels = {2: "easy", 5: "medium", 10: "hard"}
    if marks_distribution:
        for mark, count in marks_distribution.items():
            difficulty = mark_levels.get(int(mark), overall_difficulty)
            plan.extend([{"marks": int(mark), "difficulty": difficulty}] * count)
    return plan

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_questions_from_prompt(request):
    subject = request.data.get("subject")
    topic = request.data.get("topic")
    difficulty = request.data.get("difficulty", "medium")
    course_code = request.data.get("course_code", "BCA6DSC99")
    qp_code = request.data.get("qp_code", "9999")

    if not subject or not topic:
        return Response({"error": "Subject and topic are required."}, status=400)

    def parse_questions(raw_text, marks_value):
        lines = raw_text.strip().splitlines()
        results = []
        for line in lines:
            line = line.strip()
            if not line or not line[0].isdigit() or '.' not in line:
                continue
            q_text = sanitize(line[line.find(".") + 1:].strip())
            q_text = clean_marks_suffix(q_text)
            if is_valid_question(q_text) and "####" not in q_text and not q_text.lower().startswith("question"):
                results.append({
                    "question_text": q_text,
                    "marks": marks_value,
                    "difficulty": difficulty,
                    "subject": subject,
                    "topic": topic,
                    "used_in_paper": False,
                    "final_selection": True,
                    "source": "mistral-local"
                })
        return results

    required = {2: 12, 5: 8, 10: 3}
    grouped = {2: [], 5: [], 10: []}

    prompt = (
        f"Generate 12 two-mark, 8 five-mark, and 3 ten-mark exam-style questions for the subject '{subject}' on the topic '{topic}'.\n"
        "Group them as follows:\n**Two Mark Questions:**\n1. ...\n**Five Mark Questions:**\n1. ...\n**Ten Mark Questions:**\n1. ...\n"
        "Only return the questions. Do not include answers or metadata."
    )

    try:
        raw = call_chatgpt(prompt, role="examiner", max_tokens=4096)
        current_marks = None
        for line in raw.strip().splitlines():
            line = line.strip()
            if "**two mark" in line.lower():
                current_marks = 2
                continue
            elif "**five mark" in line.lower():
                current_marks = 5
                continue
            elif "**ten mark" in line.lower():
                current_marks = 10
                continue
            elif "**" in line:
                current_marks = None
                continue

            if line and line[0].isdigit() and '.' in line and current_marks:
                q_text = sanitize(line[line.find(".") + 1:].strip())
                q_text = clean_marks_suffix(q_text)
                if is_valid_question(q_text) and "####" not in q_text and not q_text.lower().startswith("question"):
                    grouped[current_marks].append({
                        "question_text": q_text,
                        "marks": current_marks,
                        "difficulty": difficulty,
                        "subject": subject,
                        "topic": topic,
                        "used_in_paper": False,
                        "final_selection": True,
                        "source": "mistral-local"
                    })
    except Exception as e:
        return Response({"error": f"LLM call failed: {str(e)}"}, status=500)

    for mark, shortfall in {k: required[k] - len(grouped[k]) for k in required if len(grouped[k]) < required[k]}.items():
        if shortfall > 0:
            retry_prompt = (
                f"Generate {shortfall} {mark}-mark questions for the subject '{subject}' on the topic '{topic}'.\n"
                "Only return the questions."
            )
            raw_retry = call_chatgpt(retry_prompt, role="examiner")
            extra = parse_questions(raw_retry, mark)
            grouped[mark].extend(extra[:shortfall])

    final_check = {k: required[k] - len(grouped[k]) for k in required if len(grouped[k]) < required[k]}
    if final_check:
        return Response({"error": f"Missing required number of questions: {final_check}"}, status=500)

    all_qs = grouped[2][:12] + grouped[5][:8] + grouped[10][:3]
    for q in all_qs:
        collection.insert_one(q)
        q["_id"] = str(q["_id"])

    pdf_url = generate_pdf_bmscw(subject_title=subject, course_code=course_code, qp_code=qp_code,
                                 qs_2m=grouped[2][:12], qs_5m=grouped[5][:8], qs_10m=grouped[10][:3])

    return Response({"questions": all_qs, "pdf_url": pdf_url})






from .pdf_generator import safe_unicode
import logging

logger = logging.getLogger(__name__)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_mcq(request):
    from .pdf_generator import safe_unicode

    subject = request.data.get("subject")
    prompt = request.data.get("prompt")
    num_questions = int(request.data.get("num_questions", 10))
    difficulty = request.data.get("difficulty", "medium")

    #  Force structure in prompt
    raw_prompt = (
        f"Generate exactly {num_questions} multiple-choice questions (MCQs) on the topic '{prompt}' "
        f"in the subject '{subject}'.\n\n"
        "Instructions:\n"
        "- Each MCQ must start with 'Question:'\n"
        "- Each option must begin on a **new line** labeled A., B., C., D.\n"
        "- Do not include answers or explanations.\n"
        "- Separate each question clearly using two newlines.\n\n"
        "Format:\n"
        "Question: What is ...?\n"
        "A. Option A\n"
        "B. Option B\n"
        "C. Option C\n"
        "D. Option D\n\n"
        f"Generate exactly {num_questions} MCQs in this format."
    )

    raw = call_chatgpt(raw_prompt, role="mcq")
    print(" Raw LLM output:\n", raw[:1000])

    parsed_mcqs = parse_mcq_blocks(raw)
    print(f" Parsed {len(parsed_mcqs)} MCQs")

    valid_mcqs = [
        q for q in parsed_mcqs
        if isinstance(q, dict)
        and "question_text" in q
        and isinstance(q["question_text"], str)
        and "options" in q
        and isinstance(q["options"], list)
        and len(q["options"]) == 4
        and not "####" in q["question_text"]
        and not q["question_text"].lower().startswith("question")  # Skip broken ones
    ][:num_questions]

    if not valid_mcqs:
        return Response({"error": "No valid MCQs parsed. Try again with improved topic or prompt."}, status=500)

    # Save
    cleaned_output = []
    for q in valid_mcqs:
        q_text = safe_unicode(q["question_text"])
        options = [safe_unicode(opt) for opt in q["options"]]

        GPTQuestions.objects.create(
            question_text=q_text,
            options=options,
            marks=1,
            difficulty=difficulty,
            used_in_paper=False,
            subject=subject,
            final_selection=True,
            source="mistral-local"
        )

        cleaned_output.append({
            "question": q_text,
            "options": options
        })

    try:
        pdf_url = generate_mcq_pdf({"questions": cleaned_output, "subject": subject})

    except Exception as e:
        return Response({"error": f"PDF generation failed: {str(e)}"}, status=500)

    return Response({"questions": cleaned_output, "pdf_url": str(pdf_url)})


