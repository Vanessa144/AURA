from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import usuario_atual
from ..models import Atividade, Categoria, Usuario
from ..schemas import AtividadeIn, AtividadeOut, Status, StatusIn

router = APIRouter(prefix="/atividades", tags=["atividades"])


def _buscar(db: Session, usuario: Usuario, atividade_id: int) -> Atividade:
    atividade = db.scalar(
        select(Atividade).where(Atividade.id == atividade_id, Atividade.usuario_id == usuario.id)
    )
    if atividade is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Atividade não encontrada.")
    return atividade


def _validar_categoria(db: Session, categoria_id: int) -> None:
    if db.get(Categoria, categoria_id) is None:
        raise HTTPException(422, "Categoria inexistente.")


def _aplicar_status(atividade: Atividade, novo: str) -> None:
    if novo == "feito" and atividade.status != "feito":
        atividade.concluida_em = datetime.now()
    elif novo != "feito":
        atividade.concluida_em = None
    atividade.status = novo


@router.get("", response_model=list[AtividadeOut])
def listar(
    data: Optional[date] = None,
    categoria_id: Optional[int] = None,
    status_: Optional[Status] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
):
    consulta = select(Atividade).where(Atividade.usuario_id == usuario.id)
    if data is not None:
        consulta = consulta.where(Atividade.data == data)
    if categoria_id is not None:
        consulta = consulta.where(Atividade.categoria_id == categoria_id)
    if status_ is not None:
        consulta = consulta.where(Atividade.status == status_)
    consulta = consulta.order_by(
        Atividade.data, Atividade.hora_inicio.is_(None), Atividade.hora_inicio, Atividade.id
    )
    return db.scalars(consulta).unique().all()


@router.post("", response_model=AtividadeOut, status_code=status.HTTP_201_CREATED)
def criar(body: AtividadeIn, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    _validar_categoria(db, body.categoria_id)
    atividade = Atividade(
        usuario_id=usuario.id,
        categoria_id=body.categoria_id,
        titulo=body.titulo,
        descricao=body.descricao,
        data=body.data,
        hora_inicio=body.hora_inicio,
        hora_fim=body.hora_fim,
    )
    _aplicar_status(atividade, body.status)
    db.add(atividade)
    db.commit()
    db.refresh(atividade)
    return atividade


@router.put("/{atividade_id}", response_model=AtividadeOut)
def editar(
    atividade_id: int,
    body: AtividadeIn,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
):
    atividade = _buscar(db, usuario, atividade_id)
    _validar_categoria(db, body.categoria_id)
    atividade.categoria_id = body.categoria_id
    atividade.titulo = body.titulo
    atividade.descricao = body.descricao
    atividade.data = body.data
    atividade.hora_inicio = body.hora_inicio
    atividade.hora_fim = body.hora_fim
    _aplicar_status(atividade, body.status)
    db.commit()
    db.refresh(atividade)
    return atividade


@router.patch("/{atividade_id}/status", response_model=AtividadeOut)
def mudar_status(
    atividade_id: int,
    body: StatusIn,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
):
    atividade = _buscar(db, usuario, atividade_id)
    _aplicar_status(atividade, body.status)
    db.commit()
    db.refresh(atividade)
    return atividade


@router.delete("/{atividade_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir(atividade_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    atividade = _buscar(db, usuario, atividade_id)
    db.delete(atividade)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
