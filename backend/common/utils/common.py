def normalize_email(email: str) -> str:
    """Trim and lowercase an email (the DB stores emails lowercased)."""
    return email.strip().lower()


def extract_email_domain(email: str) -> str:
    """Return the lowercase domain part of an email. Raises ValueError if malformed."""
    _, separator, domain = normalize_email(email).rpartition("@")
    if not separator or not domain:
        raise ValueError("Invalid email address")
    return domain


def get_pagination_offset(page_no: int, page_size: int) -> int:
    """SQL OFFSET for 1-based page numbers."""
    return max(page_no - 1, 0) * page_size
