"""Shared domain models for ProCert."""

from .chat import ConversationContext, ConversationMessage
from .content import ContentMetadata, QuestionAnswer, VectorDocument
from .enums import (
    CertificationType,
    ContentType,
    DifficultyLevel,
    ProgressType,
    _get_sort_order,
    detect_certification_from_filename,
    get_certification_display_name,
    get_certification_level,
    get_certifications_for_dropdown,
    validate_certification_code,
)
from .learning import (
    QuizResult,
    QuizSession,
    StudyRecommendation,
    validate_model,
    validate_models,
)
from .progress import (
    Achievement,
    CertificationReadiness,
    PerformanceTrend,
    UserProgress,
)
from .user import StudyPreferences, UserProfile

__all__ = [
    "Achievement",
    "CertificationReadiness",
    "CertificationType",
    "ContentMetadata",
    "ContentType",
    "ConversationContext",
    "ConversationMessage",
    "DifficultyLevel",
    "PerformanceTrend",
    "ProgressType",
    "QuestionAnswer",
    "QuizResult",
    "QuizSession",
    "StudyPreferences",
    "StudyRecommendation",
    "UserProfile",
    "UserProgress",
    "VectorDocument",
    "_get_sort_order",
    "detect_certification_from_filename",
    "get_certification_display_name",
    "get_certification_level",
    "get_certifications_for_dropdown",
    "validate_certification_code",
    "validate_model",
    "validate_models",
]
