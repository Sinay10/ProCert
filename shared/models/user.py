"""User profile and study preference models."""

import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List

from .enums import validate_certification_code


@dataclass
class StudyPreferences:
    """
    Model for user study preferences.
    """

    daily_goal_minutes: int = 30
    preferred_difficulty: str = "intermediate"
    notification_settings: Dict[str, bool] = field(
        default_factory=lambda: {
            "email_reminders": True,
            "achievement_notifications": True,
            "study_recommendations": True,
        }
    )
    preferred_study_time: str = "evening"  # morning, afternoon, evening
    quiz_length_preference: int = 10  # default number of questions

    def validate(self) -> List[str]:
        """Validate study preferences."""
        errors = []

        if self.daily_goal_minutes < 0 or self.daily_goal_minutes > 480:  # max 8 hours
            errors.append("daily_goal_minutes must be between 0 and 480")

        if self.preferred_difficulty not in ["beginner", "intermediate", "advanced"]:
            errors.append("preferred_difficulty must be 'beginner', 'intermediate', or 'advanced'")

        if self.preferred_study_time not in ["morning", "afternoon", "evening"]:
            errors.append("preferred_study_time must be 'morning', 'afternoon', or 'evening'")

        if self.quiz_length_preference < 5 or self.quiz_length_preference > 50:
            errors.append("quiz_length_preference must be between 5 and 50")

        return errors

    def is_valid(self) -> bool:
        """Check if study preferences are valid."""
        return len(self.validate()) == 0

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "daily_goal_minutes": self.daily_goal_minutes,
            "preferred_difficulty": self.preferred_difficulty,
            "notification_settings": self.notification_settings,
            "preferred_study_time": self.preferred_study_time,
            "quiz_length_preference": self.quiz_length_preference,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "StudyPreferences":
        """Create instance from dictionary."""
        return cls(
            daily_goal_minutes=data.get("daily_goal_minutes", 30),
            preferred_difficulty=data.get("preferred_difficulty", "intermediate"),
            notification_settings=data.get(
                "notification_settings",
                {"email_reminders": True, "achievement_notifications": True, "study_recommendations": True},
            ),
            preferred_study_time=data.get("preferred_study_time", "evening"),
            quiz_length_preference=data.get("quiz_length_preference", 10),
        )


@dataclass
class UserProfile:
    """
    Model for user profile and account information.
    """

    user_id: str
    email: str
    name: str
    target_certifications: List[str] = field(default_factory=list)
    study_preferences: StudyPreferences = field(default_factory=StudyPreferences)
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    last_active: datetime = field(default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    is_active: bool = True
    subscription_tier: str = "free"  # free, premium
    total_study_time: int = 0  # total minutes studied
    achievements: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def validate(self) -> List[str]:
        """Validate user profile."""
        errors = []

        if not self.user_id or not self.user_id.strip():
            errors.append("user_id is required and cannot be empty")

        if not self.email or not self.email.strip():
            errors.append("email is required and cannot be empty")

        # Basic email validation
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, self.email):
            errors.append("email must be a valid email address")

        if not self.name or not self.name.strip():
            errors.append("name is required and cannot be empty")

        # Validate target certifications
        for cert in self.target_certifications:
            if not validate_certification_code(cert):
                errors.append(f"invalid certification code: {cert}")

        if self.subscription_tier not in ["free", "premium"]:
            errors.append("subscription_tier must be 'free' or 'premium'")

        if self.total_study_time < 0:
            errors.append("total_study_time cannot be negative")

        # Validate study preferences
        pref_errors = self.study_preferences.validate()
        if pref_errors:
            errors.extend([f"study_preferences: {error}" for error in pref_errors])

        return errors

    def is_valid(self) -> bool:
        """Check if user profile is valid."""
        return len(self.validate()) == 0

    def add_certification_target(self, certification: str) -> bool:
        """Add a certification to target list if valid."""
        if validate_certification_code(certification) and certification not in self.target_certifications:
            self.target_certifications.append(certification.upper())
            return True
        return False

    def remove_certification_target(self, certification: str) -> bool:
        """Remove a certification from target list."""
        if certification.upper() in self.target_certifications:
            self.target_certifications.remove(certification.upper())
            return True
        return False

    def add_achievement(self, achievement: str) -> None:
        """Add an achievement if not already present."""
        if achievement not in self.achievements:
            self.achievements.append(achievement)

    def update_last_active(self) -> None:
        """Update the last active timestamp."""
        self.last_active = datetime.now(timezone.utc).replace(tzinfo=None)

    def add_study_time(self, minutes: int) -> None:
        """Add study time to total."""
        if minutes > 0:
            self.total_study_time += minutes

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for storage."""
        return {
            "user_id": self.user_id,
            "email": self.email,
            "name": self.name,
            "target_certifications": self.target_certifications,
            "study_preferences": self.study_preferences.to_dict(),
            "created_at": self.created_at.isoformat(),
            "last_active": self.last_active.isoformat(),
            "is_active": self.is_active,
            "subscription_tier": self.subscription_tier,
            "total_study_time": self.total_study_time,
            "achievements": self.achievements,
            "metadata": self.metadata,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "UserProfile":
        """Create instance from dictionary."""
        study_prefs_data = data.get("study_preferences", {})
        study_preferences = StudyPreferences.from_dict(study_prefs_data)

        return cls(
            user_id=data["user_id"],
            email=data["email"],
            name=data["name"],
            target_certifications=data.get("target_certifications", []),
            study_preferences=study_preferences,
            created_at=datetime.fromisoformat(
                data.get("created_at", datetime.now(timezone.utc).replace(tzinfo=None).isoformat())
            ),
            last_active=datetime.fromisoformat(
                data.get("last_active", datetime.now(timezone.utc).replace(tzinfo=None).isoformat())
            ),
            is_active=data.get("is_active", True),
            subscription_tier=data.get("subscription_tier", "free"),
            total_study_time=data.get("total_study_time", 0),
            achievements=data.get("achievements", []),
            metadata=data.get("metadata", {}),
        )
