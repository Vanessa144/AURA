from datetime import date, datetime, time
from typing import Optional

from sqlalchemy import Date, DateTime, ForeignKey, Numeric, SmallInteger, String, Time, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    senha_hash: Mapped[Optional[str]] = mapped_column(String(255))
    google_sub: Mapped[Optional[str]] = mapped_column(String(64), unique=True)
    google_calendar_token: Mapped[Optional[str]] = mapped_column(String(1000))
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500))
    criado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    @property
    def tem_google(self) -> bool:
        return self.google_sub is not None

    @property
    def tem_senha(self) -> bool:
        return self.senha_hash is not None

    @property
    def tem_google_agenda(self) -> bool:
        return self.google_calendar_token is not None


class Categoria(Base):
    __tablename__ = "categorias"

    id: Mapped[int] = mapped_column(primary_key=True)
    chave: Mapped[str] = mapped_column(String(30), unique=True)
    nome: Mapped[str] = mapped_column(String(60))
    cor: Mapped[str] = mapped_column(String(7))
    ordem: Mapped[int] = mapped_column(SmallInteger, default=0)


class Atividade(Base):
    __tablename__ = "atividades"

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"))
    categoria_id: Mapped[int] = mapped_column(ForeignKey("categorias.id"))
    titulo: Mapped[str] = mapped_column(String(150))
    descricao: Mapped[Optional[str]] = mapped_column(String(1000))
    data: Mapped[date] = mapped_column(Date)
    hora_inicio: Mapped[Optional[time]] = mapped_column(Time)
    hora_fim: Mapped[Optional[time]] = mapped_column(Time)
    status: Mapped[str] = mapped_column(String(10), default="a_fazer")
    concluida_em: Mapped[Optional[datetime]] = mapped_column(DateTime)
    criado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    atualizado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    categoria: Mapped[Categoria] = relationship(lazy="joined")


class CheckinEnergia(Base):
    __tablename__ = "checkins_energia"
    __table_args__ = (UniqueConstraint("usuario_id", "data", name="uq_checkin_usuario_dia"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id", ondelete="CASCADE"))
    data: Mapped[date] = mapped_column(Date)
    horas_sono: Mapped[float] = mapped_column(Numeric(3, 1, asdecimal=False))
    qualidade_sono: Mapped[int] = mapped_column(SmallInteger)
    energia: Mapped[int] = mapped_column(SmallInteger)
    foco: Mapped[int] = mapped_column(SmallInteger)
    estresse: Mapped[int] = mapped_column(SmallInteger)
    periodo_rende: Mapped[str] = mapped_column(String(10))
    pontuacao: Mapped[int] = mapped_column(SmallInteger)
    nivel: Mapped[str] = mapped_column(String(10))
    criado_em: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())