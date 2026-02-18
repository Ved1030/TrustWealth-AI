import hashlib
import secrets


def hash_string(value: str) -> str:

    return hashlib.sha256(value.encode()).hexdigest()


def generate_api_key() -> str:

    return secrets.token_hex(32)


def verify_api_key(
    provided_key: str,
    stored_key: str
) -> bool:

    return hash_string(provided_key) == stored_key


def generate_token(length=32):

    return secrets.token_urlsafe(length)
