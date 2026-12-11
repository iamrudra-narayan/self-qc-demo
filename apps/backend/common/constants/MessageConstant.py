from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class MessageConstant:
    """A user-facing message with a stable machine code and its HTTP status.

    `m_code` is the stable identifier the UI can switch on; `code` is the HTTP status.
    `message` may contain `{0}`, `{1}`... placeholders filled from positional params.
    """

    m_code: str
    message: str
    code: int


class MessageConstants:
    # --- SUCCESS (1xxx) ------------------------------------------------------
    SERVICE_RUNNING = MessageConstant("1001", "Service is running.", 200)
    LOGIN_SUCCESS = MessageConstant("1002", "Logged in successfully.", 200)
    TOKEN_REFRESHED = MessageConstant("1003", "Token refreshed successfully.", 200)
    LOGOUT_SUCCESS = MessageConstant("1004", "Logged out successfully.", 200)
    SIGNUP_SUCCESS = MessageConstant("1005", "Account created. Please verify your email.", 201)
    EMAIL_VERIFIED = MessageConstant("1006", "Email verified successfully.", 200)
    VERIFICATION_EMAIL_RESENT = MessageConstant("1007", "Verification email sent.", 200)
    OTP_SENT = MessageConstant("1008", "OTP sent successfully.", 200)
    PASSWORD_RESET_SUCCESS = MessageConstant("1009", "Password reset successfully.", 200)
    PASSWORD_CHANGED_SUCCESS = MessageConstant("1010", "Password changed successfully.", 200)
    DATA_FETCHED = MessageConstant("1011", "Data fetched successfully.", 200)
    DATA_CREATED = MessageConstant("1012", "Created successfully.", 201)
    DATA_UPDATED = MessageConstant("1013", "Updated successfully.", 200)
    DATA_DELETED = MessageConstant("1014", "Deleted successfully.", 200)
    QC_RUN_SUBMITTED = MessageConstant("1015", "QC run submitted successfully.", 201)
    QC_RUN_CANCELLED = MessageConstant("1016", "QC run cancelled successfully.", 200)

    # --- AUTH & ACCESS (2xxx) ------------------------------------------------
    INVALID_CREDENTIALS = MessageConstant("2001", "Invalid email or password.", 401)
    INVALID_TOKEN = MessageConstant("2002", "Invalid or expired token.", 401)
    INVALID_REFRESH_TOKEN = MessageConstant("2003", "Invalid or expired refresh token.", 401)
    UNAUTHORIZED = MessageConstant("2004", "Authentication required.", 401)
    FORBIDDEN = MessageConstant("2005", "You don't have permission to perform this action.", 403)
    SUPER_ADMIN_REQUIRED = MessageConstant("2006", "Super Admin access required.", 403)
    ACCOUNT_NOT_ACTIVE = MessageConstant("2007", "Account is not active. Current status: {0}.", 403)
    ACCOUNT_LOCKED = MessageConstant("2008", "Account is temporarily locked. Please try again later.", 423)
    EMAIL_DOMAIN_BLOCKED = MessageConstant("2009", "Sign up with your work email. This domain is not allowed.", 403)
    EMAIL_ALREADY_REGISTERED = MessageConstant("2010", "Email already registered.", 409)
    EMAIL_ALREADY_VERIFIED = MessageConstant("2011", "Email already verified. Please sign in.", 400)
    INVALID_VERIFICATION_TOKEN = MessageConstant("2012", "Invalid or expired verification link.", 400)
    INVALID_OTP = MessageConstant("2013", "Invalid or expired OTP.", 400)
    INVALID_PASSWORD = MessageConstant(
        "2014", "Password must be {0}-{1} characters and contain at least one letter and one number.", 400
    )
    INVALID_OLD_PASSWORD = MessageConstant("2015", "Current password is incorrect.", 400)
    CONFLICT_OLD_NEW_PASSWORD = MessageConstant("2016", "New password can't be the same as the old password.", 400)
    RATE_LIMIT_EXCEEDED = MessageConstant("2017", "Too many requests. Please try again later.", 429)

    # --- RESOURCES (3xxx) ----------------------------------------------------
    USER_NOT_FOUND = MessageConstant("3001", "User not found.", 404)
    DOMAIN_NOT_FOUND = MessageConstant("3002", "Domain not found.", 404)
    PROJECT_NOT_FOUND = MessageConstant("3003", "Project not found.", 404)
    CHECKLIST_NOT_FOUND = MessageConstant("3004", "Checklist not found.", 404)
    CHECKLIST_NOT_PUBLISHED = MessageConstant("3005", "Checklist must be published before running QC.", 400)
    SAMPLE_PDF_NOT_FOUND = MessageConstant("3006", "Sample drawing not found.", 404)
    QC_RUN_NOT_FOUND = MessageConstant("3007", "QC run not found.", 404)
    QC_RUN_CANCEL_NOT_ALLOWED = MessageConstant("3008", "This QC run can no longer be cancelled.", 409)
    RESOURCE_NOT_FOUND = MessageConstant("3009", "Resource not found.", 404)
    QUOTA_EXCEEDED = MessageConstant("3010", "QC run quota exceeded for your account.", 429)

    # --- VALIDATION & UPLOADS (4xxx) -----------------------------------------
    VALIDATION_ERROR = MessageConstant("4001", "{0}", 422)
    BAD_REQUEST = MessageConstant("4002", "{0}", 400)
    INVALID_FILE_TYPE = MessageConstant("4003", "Only PDF files are allowed.", 400)
    FILE_TOO_LARGE = MessageConstant("4004", "File exceeds the maximum allowed size of {0} MB.", 413)
    TOO_MANY_FILES = MessageConstant("4005", "You can upload at most {0} files per run.", 400)

    # --- SERVER (5xxx) -------------------------------------------------------
    SERVER_ERROR = MessageConstant("5001", "Internal server error. Please try again later.", 500)
    DATABASE_UNAVAILABLE = MessageConstant("5002", "Database is unavailable. Please try again later.", 503)
