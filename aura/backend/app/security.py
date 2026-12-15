from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from .config import settings

_ph = PasswordHasher()


def hash_senha(senha: str) -> str:
    """Gera o hash Argon2 (inclui salt) que vai para usuarios.senha_hash."""
    return _ph.hash(senha)


def verificar_senha(senha_hash: str, senha: str) -> bool:
    try:
        return _ph.verify(senha_hash, senha)
    except (VerificationError, InvalidHashError):
        return False


def criar_token(usuario_id: int) -> str:
    agora = datetime.now(timezone.utc)
    payload = {
        "sub": str(usuario_id),
        "iat": agora,
        "exp": agora + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decodificar_token(token: str) -> dict:
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
