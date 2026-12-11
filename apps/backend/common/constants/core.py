import hashlib
import hmac
import secrets
import string

import bcrypt

BCRYPT_ROUNDS = 12


class SecurityUtils:
    """Password hashing, one-time token generation and token hashing helpers."""

    @staticmethod
    def hash_password(password: str) -> str:
        # bcrypt only considers the first 72 bytes; PASSWORD_MAX_LENGTH keeps input below that.
        salt = bcrypt.gensalt(rounds=BCRYPT_ROUNDS)
        return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

    @staticmethod
    def verify_password(password: str, password_hash: str) -> bool:
        try:
            return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
        except ValueError:
            # Malformed hash in the DB must not crash the request.
            return False

    @staticmethod
    def generate_secure_token(nbytes: int = 32) -> str:
        """URL-safe random token for email verification links."""
        return secrets.token_urlsafe(nbytes)

    @staticmethod
    def generate_otp(length: int = 6) -> str:
        """Numeric OTP for password reset."""
        return "".join(secrets.choice(string.digits) for _ in range(length))

    @staticmethod
    def hash_token(token: str) -> str:
        """SHA-256 hex digest. Only hashes are stored; raw tokens/OTPs are never persisted."""
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    @staticmethod
    def compare_hashes(hash_a: str, hash_b: str) -> bool:
        """Constant-time comparison for stored hashes."""
        return hmac.compare_digest(hash_a, hash_b)
