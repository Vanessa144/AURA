from datetime import date, datetime, time
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

Status = Literal["a_fazer", "fazendo", "feito"]
Periodo = Literal["manha", "tarde", "noite"]
Nivel = Literal["baixa", "media", "alta"]


# ---------- Autenticação ----------
class UsuarioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    nome: str
    email: str
    avatar_url: Optional[str] = None
    criado_em: Optional[datetime] = None
    tem_google: bool = False
    tem_senha: bool = False


class PerfilIn(BaseModel):
    nome: str = Field(min_length=2, max_length=120)

    @field_validator("nome")
    @classmethod
    def _nome(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 2:
            raise ValueError("O nome deve ter pelo menos 2 caracteres.")
        return v


class RegistroIn(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    email: EmailStr
    senha: str = Field(min_length=8, max_length=128)

    @field_validator("nome")
    @classmethod
    def _nome(cls, v: str) -> str:
        return v.strip()

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


class LoginIn(BaseModel):
    email: EmailStr
    senha: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


class GoogleIn(BaseModel):
    credential: str = Field(min_length=10)


class EsqueciSenhaIn(BaseModel):
    email: EmailStr

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


class EsqueciSenhaOut(BaseModel):
    mensagem: str
    codigo_debug: Optional[str] = None


class RedefinirSenhaIn(BaseModel):
    email: EmailStr
    codigo: str = Field(min_length=6, max_length=6)
    nova_senha: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        return v.strip().lower()


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    usuario: UsuarioOut


# ---------- Categorias ----------
class CategoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    chave: str
    nome: str
    cor: str


# ---------- Atividades ----------
class AtividadeIn(BaseModel):
    titulo: str = Field(min_length=1, max_length=150)
    descricao: Optional[str] = Field(default=None, max_length=1000)
    categoria_id: int
    data: date
    hora_inicio: Optional[time] = None
    hora_fim: Optional[time] = None
    status: Status = "a_fazer"

    @field_validator("titulo")
    @classmethod
    def _titulo(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Informe um título para a atividade.")
        return v

    @model_validator(mode="after")
    def _horarios(self):
        if (self.hora_inicio is None) != (self.hora_fim is None):
            raise ValueError("Informe o horário de início e o de término (ou nenhum dos dois).")
        if self.hora_inicio and self.hora_fim and self.hora_fim <= self.hora_inicio:
            raise ValueError("O horário de término deve ser depois do início.")
        return self


class StatusIn(BaseModel):
    status: Status


class AtividadeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    titulo: str
    descricao: Optional[str] = None
    data: date
    hora_inicio: Optional[time] = None
    hora_fim: Optional[time] = None
    status: Status
    concluida_em: Optional[datetime] = None
    categoria: CategoriaOut


# ---------- Nível de energia ----------
class CheckinIn(BaseModel):
    data: Optional[date] = None
    horas_sono: float = Field(ge=0, le=14)
    qualidade_sono: int = Field(ge=1, le=5)
    energia: int = Field(ge=1, le=5)
    foco: int = Field(ge=1, le=5)
    estresse: int = Field(ge=1, le=5)
    periodo_rende: Periodo


class HorarioEstudo(BaseModel):
    inicio: str
    fim: str
    periodo: Periodo


class Recomendacoes(BaseModel):
    max_tarefas: int
    tarefas_pendentes: int
    tarefas_acima_do_ideal: int
    horarios_estudo: list[HorarioEstudo]
    minutos_estudo_sugeridos: int
    foco_minutos: int
    pausa_minutos: int
    mensagem: str


class CheckinOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    data: date
    horas_sono: float
    qualidade_sono: int
    energia: int
    foco: int
    estresse: int
    periodo_rende: Periodo
    pontuacao: int
    nivel: Nivel
    recomendacoes: Recomendacoes
