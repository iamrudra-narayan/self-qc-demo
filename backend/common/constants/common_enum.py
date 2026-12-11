"""Enums mirroring the CHECK constraints in the database schema.

Lower-case values are stored in the DB. `DatePreset` uses the upper-case values
exposed in the API query parameters.
"""

from enum import StrEnum


class RoleCode(StrEnum):
    SUPER_ADMIN = "super_admin"
    USER = "user"


class UserStatus(StrEnum):
    PENDING_EMAIL = "pending_email"
    PENDING_APPROVAL = "pending_approval"
    ACTIVE = "active"
    REJECTED = "rejected"
    SUSPENDED = "suspended"


class DomainStatus(StrEnum):
    ALLOWED = "allowed"
    BLOCKED = "blocked"


class DomainCreatedFrom(StrEnum):
    SYSTEM = "system"
    ADMIN = "admin"
    SIGNUP = "signup"


class RunMode(StrEnum):
    LIMITED = "limited"
    UNLIMITED = "unlimited"


class AdminNotificationMode(StrEnum):
    INSTANT = "instant"
    DAILY_SUMMARY = "daily_summary"


class ProjectScope(StrEnum):
    STANDARD = "standard"
    DOMAIN = "domain"


class ChecklistStatus(StrEnum):
    DRAFT = "draft"
    PUBLISHED = "published"


class CheckSeverity(StrEnum):
    CRITICAL = "critical"
    MAJOR = "major"
    MINOR = "minor"


class ScanStatus(StrEnum):
    SCANNING = "scanning"
    CLEAN = "clean"
    INFECTED = "infected"


class QcRunStatus(StrEnum):
    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class CheckResultStatus(StrEnum):
    PASS = "pass"
    FAIL = "fail"
    FLAGGED = "flagged"


class ErrorSeverity(StrEnum):
    CRITICAL = "critical"
    ERROR = "error"
    WARNING = "warning"


class ErrorSource(StrEnum):
    QC_ENGINE = "qc_engine"
    UPLOAD = "upload"
    AUTH = "auth"
    API = "api"
    SYSTEM = "system"


class DatePreset(StrEnum):
    ALL = "ALL"
    TODAY = "TODAY"
    THIS_WEEK = "THIS_WEEK"
    THIS_MONTH = "THIS_MONTH"
    CUSTOM = "CUSTOM"
