"""Study content, extracted Q&A, and vector document models."""

import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .enums import CertificationType, ContentType, DifficultyLevel


@dataclass
class ContentMetadata:
    """
    Metadata for content items in the system.

    This model represents the core metadata for any piece of content,
    including questions, study guides, and other materials.
    """

    content_id: str
    title: str
    content_type: ContentType
    certification_type: CertificationType
    category: str
    subcategory: Optional[str] = None
    difficulty_level: DifficultyLevel = DifficultyLevel.INTERMEDIATE
    tags: List[str] = field(default_factory=list)
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    version: str = "1.0"
    source_file: str = ""
    source_bucket: str = ""
    chunk_count: int = 0
    question_count: Optional[int] = None

    def validate(self) -> List[str]:
        """
        Validate the content metadata.

        Returns:
            List of validation error messages. Empty list if valid.
        """
        errors = []

        if not self.content_id or not self.content_id.strip():
            errors.append("content_id is required and cannot be empty")

        if not self.title or not self.title.strip():
            errors.append("title is required and cannot be empty")

        if not self.category or not self.category.strip():
            errors.append("category is required and cannot be empty")

        if self.chunk_count < 0:
            errors.append("chunk_count cannot be negative")

        if self.question_count is not None and self.question_count < 0:
            errors.append("question_count cannot be negative")

        # Validate version format (semantic versioning)
        version_pattern = r"^\d+\.\d+(\.\d+)?$"
        if not re.match(version_pattern, self.version):
            errors.append("version must follow semantic versioning format (e.g., '1.0' or '1.0.0')")

        return errors

    def is_valid(self) -> bool:
        """Check if the content metadata is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "content_id": self.content_id,
            "title": self.title,
            "content_type": self.content_type.value,
            "certification_type": self.certification_type.value,
            "category": self.category,
            "subcategory": self.subcategory,
            "difficulty_level": self.difficulty_level.value,
            "tags": self.tags,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "version": self.version,
            "source_file": self.source_file,
            "source_bucket": self.source_bucket,
            "chunk_count": self.chunk_count,
            "question_count": self.question_count,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "ContentMetadata":
        """Create instance from dictionary."""
        return cls(
            content_id=data["content_id"],
            title=data["title"],
            content_type=ContentType(data["content_type"]),
            certification_type=CertificationType(data["certification_type"]),
            category=data["category"],
            subcategory=data.get("subcategory"),
            difficulty_level=DifficultyLevel(data.get("difficulty_level", "intermediate")),
            tags=data.get("tags", []),
            created_at=datetime.fromisoformat(data["created_at"]),
            updated_at=datetime.fromisoformat(data["updated_at"]),
            version=data.get("version", "1.0"),
            source_file=data.get("source_file", ""),
            source_bucket=data.get("source_bucket", ""),
            chunk_count=data.get("chunk_count", 0),
            question_count=data.get("question_count"),
        )


@dataclass
class QuestionAnswer:
    """
    Model for question and answer pairs.

    Represents individual questions with their answers, explanations,
    and associated metadata.
    """

    question_id: str
    content_id: str
    question_text: str
    answer_options: List[str]
    correct_answer: str
    explanation: Optional[str] = None
    category: str = ""
    difficulty: DifficultyLevel = DifficultyLevel.INTERMEDIATE
    tags: List[str] = field(default_factory=list)

    def validate(self) -> List[str]:
        """
        Validate the question-answer data.

        Returns:
            List of validation error messages. Empty list if valid.
        """
        errors = []

        if not self.question_id or not self.question_id.strip():
            errors.append("question_id is required and cannot be empty")

        if not self.content_id or not self.content_id.strip():
            errors.append("content_id is required and cannot be empty")

        if not self.question_text or not self.question_text.strip():
            errors.append("question_text is required and cannot be empty")

        if not self.answer_options or len(self.answer_options) < 2:
            errors.append("at least 2 answer options are required")

        if not self.correct_answer or not self.correct_answer.strip():
            errors.append("correct_answer is required and cannot be empty")

        if self.correct_answer not in self.answer_options:
            errors.append("correct_answer must be one of the answer_options")

        return errors

    def is_valid(self) -> bool:
        """Check if the question-answer is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "question_id": self.question_id,
            "content_id": self.content_id,
            "question_text": self.question_text,
            "answer_options": self.answer_options,
            "correct_answer": self.correct_answer,
            "explanation": self.explanation,
            "category": self.category,
            "difficulty": self.difficulty.value,
            "tags": self.tags,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "QuestionAnswer":
        """Create instance from dictionary."""
        return cls(
            question_id=data["question_id"],
            content_id=data["content_id"],
            question_text=data["question_text"],
            answer_options=data["answer_options"],
            correct_answer=data["correct_answer"],
            explanation=data.get("explanation"),
            category=data.get("category", ""),
            difficulty=DifficultyLevel(data.get("difficulty", "intermediate")),
            tags=data.get("tags", []),
        )


@dataclass
class VectorDocument:
    """
    Model for vector embeddings and associated document chunks.

    Represents text chunks with their vector embeddings for semantic search,
    including certification-specific metadata for improved RAG filtering.
    """

    document_id: str
    content_id: str
    chunk_index: int
    text: str
    vector_embedding: List[float]
    certification_type: CertificationType
    certification_level: str = ""  # foundational, associate, professional, specialty
    content_type: ContentType = ContentType.STUDY_GUIDE
    category: str = ""
    subcategory: Optional[str] = None
    difficulty_level: DifficultyLevel = DifficultyLevel.INTERMEDIATE
    tags: List[str] = field(default_factory=list)
    source_file: str = ""
    source_bucket: str = ""
    chunk_size: int = 0
    processed_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    metadata: Dict[str, Any] = field(default_factory=dict)

    def validate(self) -> List[str]:
        """
        Validate the vector document data.

        Returns:
            List of validation error messages. Empty list if valid.
        """
        errors = []

        if not self.document_id or not self.document_id.strip():
            errors.append("document_id is required and cannot be empty")

        if not self.content_id or not self.content_id.strip():
            errors.append("content_id is required and cannot be empty")

        if self.chunk_index < 0:
            errors.append("chunk_index cannot be negative")

        if not self.text or not self.text.strip():
            errors.append("text is required and cannot be empty")

        if not self.vector_embedding or len(self.vector_embedding) == 0:
            errors.append("vector_embedding is required and cannot be empty")

        # Validate embedding dimensions (flexible for different models)
        # Titan: 1536, Claude: varies by model, OpenAI: 1536/3072
        valid_dimensions = [1536, 3072, 1024, 768]  # Common embedding dimensions
        if len(self.vector_embedding) not in valid_dimensions:
            errors.append(
                f"vector_embedding must have valid dimensions. Got {len(self.vector_embedding)}, expected one of {valid_dimensions}"
            )

        return errors

    def is_valid(self) -> bool:
        """Check if the vector document is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "document_id": self.document_id,
            "content_id": self.content_id,
            "chunk_index": self.chunk_index,
            "text": self.text,
            "vector_embedding": self.vector_embedding,
            "certification_type": self.certification_type.value,
            "certification_level": self.certification_level,
            "content_type": self.content_type.value,
            "category": self.category,
            "subcategory": self.subcategory,
            "difficulty_level": self.difficulty_level.value,
            "tags": self.tags,
            "source_file": self.source_file,
            "source_bucket": self.source_bucket,
            "chunk_size": self.chunk_size,
            "processed_at": self.processed_at.isoformat(),
            "metadata": self.metadata,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "VectorDocument":
        """Create instance from dictionary."""
        return cls(
            document_id=data["document_id"],
            content_id=data["content_id"],
            chunk_index=data["chunk_index"],
            text=data["text"],
            vector_embedding=data["vector_embedding"],
            certification_type=CertificationType(data["certification_type"]),
            certification_level=data.get("certification_level", ""),
            content_type=ContentType(data.get("content_type", "study_guide")),
            category=data.get("category", ""),
            subcategory=data.get("subcategory"),
            difficulty_level=DifficultyLevel(data.get("difficulty_level", "intermediate")),
            tags=data.get("tags", []),
            source_file=data.get("source_file", ""),
            source_bucket=data.get("source_bucket", ""),
            chunk_size=data.get("chunk_size", 0),
            processed_at=datetime.fromisoformat(
                data.get("processed_at", datetime.now(timezone.utc).replace(tzinfo=None).isoformat())
            ),
            metadata=data.get("metadata", {}),
        )
