
from datetime import datetime

from sqlalchemy import CheckConstraint, String, UniqueConstraint, text
from sqlalchemy.dialects.mysql import BIGINT, TIMESTAMP
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import FetchedValue

from app.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    __table_args__ = (
        UniqueConstraint("email", name="uq_usuarios_email"),
        UniqueConstraint(
            "google_sub",
            name="uq_usuarios_google_sub"
        ),
        CheckConstraint(
            "senha_hash IS NOT NULL OR google_sub IS NOT NULL",
            name="chk_usuarios_metodo_autenticacao"
        ),
    )

    id_usuario: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    nome_completo: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(254),
        nullable=False
    )

    senha_hash: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    google_sub: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    criado_em: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP")
    )

    atualizado_em: Mapped[datetime] = mapped_column(
        TIMESTAMP,
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
        server_onupdate=FetchedValue()
    )
