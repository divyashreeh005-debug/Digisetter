# exam_app/admin.py
#demo check for testing 
from django.contrib import admin
from .models import GeneratedQuestion, GPTQuestions, PrintedPaper

@admin.register(GeneratedQuestion)
class GeneratedQuestionAdmin(admin.ModelAdmin):
    list_display = ("subject", "marks", "difficulty", "created_at")
    search_fields = ("question_text", "subject")

@admin.register(GPTQuestions)
class GPTQuestionsAdmin(admin.ModelAdmin):
    
    list_display = ("subject", "difficulty", "marks", "chapter", "topic")
    list_filter = ("difficulty", "subject")
    search_fields = ("question_text",)

@admin.register(PrintedPaper)
class PrintedPaperAdmin(admin.ModelAdmin):
    list_display = ("subject_title", "user", "created_at", "pdf_url")
    search_fields = ("subject_title", "course_code", "qp_code")
