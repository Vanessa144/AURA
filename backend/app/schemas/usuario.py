
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UsuarioCreate(BaseModel):
    """Dados necessários para cadastrar uma usuária."""

    nome_completo: str = Field(min_length=1, max_length=150)

    email: EmailStr

    senha: str = Field(min_length=8, max_length=128)


class UsuarioLogin(BaseModel):
    """Dados necessários para realizar login."""

    email: EmailStr

    senha: str = Field(min_length=1, max_length=128)


class UsuarioResponse(BaseModel):
    """Dados públicos retornados pela API."""

    model_config = ConfigDict(from_attributes=True)

    id_usuario: int
    nome_completo: str
    email: EmailStr
    criado_em: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class GoogleLoginRequest(BaseModel):
    """Credencial de identidade recebida do Google."""

    id_token: str = Field(min_length=1)
