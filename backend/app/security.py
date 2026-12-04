
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token



BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not JWT_SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY não configurada no .env")


# =====================================
# PROTEÇÃO DE SENHAS - ARGON2ID
# =====================================

password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


# =====================================
# AUTENTICAÇÃO - JWT
# =====================================

def create_access_token(user_id: int) -> str:
    agora = datetime.now(timezone.utc)

    payload = {
        "sub": str(user_id),
        "iat": agora,
        "exp": agora + timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


def decode_access_token(token: str) -> dict | None:
    try:
        return jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )
    except jwt.InvalidTokenError:
        return None


# =====================================
# AUTENTICAÇÃO GOOGLE
# =====================================

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")


def verify_google_id_token(token: str) -> dict | None:
    """
    Valida o ID Token recebido do Google.
    Retorna os dados da identidade ou None se inválido.
    """

    if not GOOGLE_CLIENT_ID:
        raise RuntimeError(
            "GOOGLE_CLIENT_ID não configurado no .env"
        )

    try:
        payload = google_id_token.verify_oauth2_token(
            token,
            GoogleRequest(),
            GOOGLE_CLIENT_ID
        )

    except ValueError:
        return None

    # Exige e-mail verificado pelo Google
    if payload.get("email_verified") is not True:
        return None

    # Confirma os identificadores essenciais
    if not payload.get("sub") or not payload.get("email"):
        return None

    return payload

