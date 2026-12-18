"""Certification, content, difficulty, and progress enumerations plus helpers."""

import logging
from enum import Enum
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)


class ContentType(Enum):
    """Enumeration of supported content types."""

    QUESTION = "question"
    STUDY_GUIDE = "study_guide"
    PRACTICE_EXAM = "practice_exam"
    DOCUMENTATION = "documentation"


class CertificationType(Enum):
    """Enumeration of supported AWS certification types."""

    # Foundational
    CCP = "CCP"  # AWS Certified Cloud Practitioner
    AIP = "AIP"  # AWS Certified AI Practitioner

    # Associate Level
    MLA = "MLA"  # AWS Certified Machine Learning Engineer - Associate
    DEA = "DEA"  # AWS Certified Data Engineer - Associate
    DVA = "DVA"  # AWS Certified Developer - Associate
    SAA = "SAA"  # AWS Certified Solutions Architect - Associate
    SOA = "SOA"  # AWS Certified SysOps Administrator - Associate

    # Professional Level
    DOP = "DOP"  # AWS Certified DevOps Engineer - Professional
    SAP = "SAP"  # AWS Certified Solutions Architect - Professional

    # Specialty
    ANS = "ANS"  # AWS Certified Advanced Networking - Specialty
    MLS = "MLS"  # AWS Certified Machine Learning - Specialty
    SCS = "SCS"  # AWS Certified Security - Specialty

    # General/Unknown
    GENERAL = "GENERAL"


class DifficultyLevel(Enum):
    """Enumeration of difficulty levels."""

    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class ProgressType(Enum):
    """Enumeration of progress tracking types."""

    VIEWED = "viewed"
    ANSWERED = "answered"
    COMPLETED = "completed"


def detect_certification_from_filename(filename: str, admin_override: Optional[str] = None) -> CertificationType:
    """
    Detect certification type from filename using 3-letter codes or admin override.

    Expected format: {CODE}-{number}.{extension}
    Examples: SAA-1.pdf, CCP-study-guide.pdf, DVA-2.docx

    Args:
        filename: The filename or S3 key
        admin_override: Optional admin-selected certification code (takes precedence)

    Returns:
        CertificationType enum value (defaults to GENERAL if no match)
    """
    # Admin override takes precedence
    if admin_override:
        admin_override = admin_override.upper().strip()
        for cert_type in CertificationType:
            if cert_type.value == admin_override:
                return cert_type
        # If admin_override doesn't match any valid certification, log warning but continue
        logger.warning(f"Admin override '{admin_override}' is not a valid certification type")

    # Extract just the filename from path
    base_filename = filename.split("/")[-1].upper()

    # Try to find certification code at the beginning (preferred format)
    for cert_type in CertificationType:
        if cert_type == CertificationType.GENERAL:
            continue
        if base_filename.startswith(f"{cert_type.value}-"):
            return cert_type

    # Fallback: check if code appears anywhere in filename
    for cert_type in CertificationType:
        if cert_type == CertificationType.GENERAL:
            continue
        if cert_type.value in base_filename:
            return cert_type

    # Default to GENERAL if no certification code found
    return CertificationType.GENERAL


def get_certification_display_name(cert_type: CertificationType) -> str:
    """
    Get the full display name for a certification type.

    Args:
        cert_type: CertificationType enum value

    Returns:
        Full certification name
    """
    display_names = {
        CertificationType.CCP: "AWS Certified Cloud Practitioner",
        CertificationType.AIP: "AWS Certified AI Practitioner",
        CertificationType.MLA: "AWS Certified Machine Learning Engineer - Associate",
        CertificationType.DEA: "AWS Certified Data Engineer - Associate",
        CertificationType.DVA: "AWS Certified Developer - Associate",
        CertificationType.SAA: "AWS Certified Solutions Architect - Associate",
        CertificationType.SOA: "AWS Certified SysOps Administrator - Associate",
        CertificationType.DOP: "AWS Certified DevOps Engineer - Professional",
        CertificationType.SAP: "AWS Certified Solutions Architect - Professional",
        CertificationType.ANS: "AWS Certified Advanced Networking - Specialty",
        CertificationType.MLS: "AWS Certified Machine Learning - Specialty",
        CertificationType.SCS: "AWS Certified Security - Specialty",
        CertificationType.GENERAL: "General Content",
    }
    return display_names.get(cert_type, "Unknown Certification")


def get_certification_level(cert_type: CertificationType) -> str:
    """
    Get the certification level (foundational, associate, professional, specialty).

    Args:
        cert_type: CertificationType enum value

    Returns:
        Certification level in lowercase for consistency
    """
    foundational = [CertificationType.CCP, CertificationType.AIP]
    associate = [
        CertificationType.MLA,
        CertificationType.DEA,
        CertificationType.DVA,
        CertificationType.SAA,
        CertificationType.SOA,
    ]
    professional = [CertificationType.DOP, CertificationType.SAP]
    specialty = [CertificationType.ANS, CertificationType.MLS, CertificationType.SCS]

    if cert_type in foundational:
        return "foundational"
    elif cert_type in associate:
        return "associate"
    elif cert_type in professional:
        return "professional"
    elif cert_type in specialty:
        return "specialty"
    else:
        return "general"


def get_certifications_for_dropdown() -> List[Dict[str, str]]:
    """
    Get all certifications formatted for admin dropdown interface.

    Returns:
        List of dictionaries with code, name, and level for each certification
    """
    certifications = []

    for cert_type in CertificationType:
        certifications.append(
            {
                "code": cert_type.value,
                "name": get_certification_display_name(cert_type),
                "level": get_certification_level(cert_type),
                "sort_order": _get_sort_order(cert_type),
            }
        )

    # Sort by level and then by name
    certifications.sort(key=lambda x: (x["sort_order"], x["name"]))
    return certifications


def _get_sort_order(cert_type: CertificationType) -> int:
    """Helper function to determine sort order for certifications."""
    level_order = {"General": 0, "Foundational": 1, "Associate": 2, "Professional": 3, "Specialty": 4}
    return level_order.get(get_certification_level(cert_type), 5)


def validate_certification_code(code: str) -> bool:
    """
    Validate if a certification code is valid.

    Args:
        code: Certification code to validate

    Returns:
        True if valid, False otherwise
    """
    if not code:
        return False

    code = code.upper().strip()
    return any(cert_type.value == code for cert_type in CertificationType)
