"""User progress, achievements, trends, and readiness models."""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from .enums import CertificationType, ProgressType


@dataclass
class UserProgress:
    """
    Model for tracking user progress and interactions.

    Records user interactions with content including completion status,
    scores, and time spent.
    """

    user_id: str
    content_id: str
    progress_type: ProgressType
    score: Optional[float] = None
    time_spent: int = 0  # seconds
    timestamp: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    session_id: str = ""

    def validate(self) -> List[str]:
        """
        Validate the user progress data.

        Returns:
            List of validation error messages. Empty list if valid.
        """
        errors = []

        if not self.user_id or not self.user_id.strip():
            errors.append("user_id is required and cannot be empty")

        if not self.content_id or not self.content_id.strip():
            errors.append("content_id is required and cannot be empty")

        if self.score is not None and (self.score < 0 or self.score > 100):
            errors.append("score must be between 0 and 100")

        if self.time_spent < 0:
            errors.append("time_spent cannot be negative")

        return errors

    def is_valid(self) -> bool:
        """Check if the user progress is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "user_id": self.user_id,
            "content_id": self.content_id,
            "progress_type": self.progress_type.value,
            "score": self.score,
            "time_spent": self.time_spent,
            "timestamp": self.timestamp.isoformat(),
            "session_id": self.session_id,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "UserProgress":
        """Create instance from dictionary."""
        return cls(
            user_id=data["user_id"],
            content_id=data["content_id"],
            progress_type=ProgressType(data["progress_type"]),
            score=data.get("score"),
            time_spent=data.get("time_spent", 0),
            timestamp=datetime.fromisoformat(data["timestamp"]),
            session_id=data.get("session_id", ""),
        )


@dataclass
class Achievement:
    """
    Model for user achievements and milestones.
    """

    achievement_id: str
    user_id: str
    achievement_type: str  # 'streak', 'score', 'completion', 'time', 'milestone'
    title: str
    description: str
    criteria: Dict[str, Any]  # Achievement criteria (e.g., {'streak_days': 7, 'certification': 'SAA'})
    earned_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    certification_type: Optional[CertificationType] = None
    badge_icon: str = ""
    points: int = 0
    metadata: Dict[str, Any] = field(default_factory=dict)

    def validate(self) -> List[str]:
        """Validate achievement data."""
        errors = []

        if not self.achievement_id or not self.achievement_id.strip():
            errors.append("achievement_id is required and cannot be empty")

        if not self.user_id or not self.user_id.strip():
            errors.append("user_id is required and cannot be empty")

        if not self.achievement_type or self.achievement_type not in [
            "streak",
            "score",
            "completion",
            "time",
            "milestone",
        ]:
            errors.append("achievement_type must be one of: streak, score, completion, time, milestone")

        if not self.title or not self.title.strip():
            errors.append("title is required and cannot be empty")

        if not self.description or not self.description.strip():
            errors.append("description is required and cannot be empty")

        if self.points < 0:
            errors.append("points cannot be negative")

        return errors

    def is_valid(self) -> bool:
        """Check if achievement is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "achievement_id": self.achievement_id,
            "user_id": self.user_id,
            "achievement_type": self.achievement_type,
            "title": self.title,
            "description": self.description,
            "criteria": self.criteria,
            "earned_at": self.earned_at.isoformat(),
            "certification_type": self.certification_type.value if self.certification_type else None,
            "badge_icon": self.badge_icon,
            "points": self.points,
            "metadata": self.metadata,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Achievement":
        """Create instance from dictionary."""
        return cls(
            achievement_id=data["achievement_id"],
            user_id=data["user_id"],
            achievement_type=data["achievement_type"],
            title=data["title"],
            description=data["description"],
            criteria=data.get("criteria", {}),
            earned_at=datetime.fromisoformat(data["earned_at"]),
            certification_type=CertificationType(data["certification_type"])
            if data.get("certification_type")
            else None,
            badge_icon=data.get("badge_icon", ""),
            points=data.get("points", 0),
            metadata=data.get("metadata", {}),
        )


@dataclass
class PerformanceTrend:
    """
    Model for performance trend data over time.
    """

    user_id: str
    certification_type: CertificationType
    date: datetime
    metrics: Dict[str, float]  # e.g., {'avg_score': 85.5, 'completion_rate': 60.0, 'time_spent': 120}
    category_breakdown: Dict[str, Dict[str, float]] = field(default_factory=dict)
    difficulty_breakdown: Dict[str, Dict[str, float]] = field(default_factory=dict)

    def validate(self) -> List[str]:
        """Validate performance trend data."""
        errors = []

        if not self.user_id or not self.user_id.strip():
            errors.append("user_id is required and cannot be empty")

        if not self.metrics:
            errors.append("metrics cannot be empty")

        return errors

    def is_valid(self) -> bool:
        """Check if performance trend is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "user_id": self.user_id,
            "certification_type": self.certification_type.value,
            "date": self.date.isoformat(),
            "metrics": self.metrics,
            "category_breakdown": self.category_breakdown,
            "difficulty_breakdown": self.difficulty_breakdown,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "PerformanceTrend":
        """Create instance from dictionary."""
        return cls(
            user_id=data["user_id"],
            certification_type=CertificationType(data["certification_type"]),
            date=datetime.fromisoformat(data["date"]),
            metrics=data.get("metrics", {}),
            category_breakdown=data.get("category_breakdown", {}),
            difficulty_breakdown=data.get("difficulty_breakdown", {}),
        )


@dataclass
class CertificationReadiness:
    """
    Model for certification readiness assessment.
    """

    user_id: str
    certification_type: CertificationType
    readiness_score: float  # 0-100 percentage
    estimated_study_time_hours: int
    weak_areas: List[str]
    strong_areas: List[str]
    recommended_actions: List[str]
    assessment_date: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    confidence_level: str = "low"  # low, medium, high
    predicted_pass_probability: float = 0.0  # 0-100 percentage

    def validate(self) -> List[str]:
        """Validate certification readiness data."""
        errors = []

        if not self.user_id or not self.user_id.strip():
            errors.append("user_id is required and cannot be empty")

        if self.readiness_score < 0 or self.readiness_score > 100:
            errors.append("readiness_score must be between 0 and 100")

        if self.estimated_study_time_hours < 0:
            errors.append("estimated_study_time_hours cannot be negative")

        if self.confidence_level not in ["low", "medium", "high"]:
            errors.append("confidence_level must be 'low', 'medium', or 'high'")

        if self.predicted_pass_probability < 0 or self.predicted_pass_probability > 100:
            errors.append("predicted_pass_probability must be between 0 and 100")

        return errors

    def is_valid(self) -> bool:
        """Check if certification readiness is valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "user_id": self.user_id,
            "certification_type": self.certification_type.value,
            "readiness_score": self.readiness_score,
            "estimated_study_time_hours": self.estimated_study_time_hours,
            "weak_areas": self.weak_areas,
            "strong_areas": self.strong_areas,
            "recommended_actions": self.recommended_actions,
            "assessment_date": self.assessment_date.isoformat(),
            "confidence_level": self.confidence_level,
            "predicted_pass_probability": self.predicted_pass_probability,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "CertificationReadiness":
        """Create instance from dictionary."""
        return cls(
            user_id=data["user_id"],
            certification_type=CertificationType(data["certification_type"]),
            readiness_score=data.get("readiness_score", 0.0),
            estimated_study_time_hours=data.get("estimated_study_time_hours", 0),
            weak_areas=data.get("weak_areas", []),
            strong_areas=data.get("strong_areas", []),
            recommended_actions=data.get("recommended_actions", []),
            assessment_date=datetime.fromisoformat(
                data.get("assessment_date", datetime.now(timezone.utc).replace(tzinfo=None).isoformat())
            ),
            confidence_level=data.get("confidence_level", "low"),
            predicted_pass_probability=data.get("predicted_pass_probability", 0.0),
        )
