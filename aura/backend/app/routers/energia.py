from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import usuario_atual
from ..models import Atividade, CheckinEnergia, Usuario
from ..schemas import CheckinIn, CheckinOut
from ..servicos_energia import (
    PERGUNTAS,
    calcular_pontuacao,
    montar_recomendacoes,
    nivel_da_pontuacao,
)

router = APIRouter(prefix="/energia", tags=["nível de energia"])


def _saida(db: Session, usuario: Usuario, checkin: CheckinEnergia) -> CheckinOut:
    atividades = db.scalars(
        select(Atividade).where(Atividade.usuario_id == usuario.id, Atividade.data == checkin.data)
    ).unique().all()
    recomendacoes = montar_recomendacoes(checkin.periodo_rende, checkin.nivel, atividades)
    return CheckinOut.model_validate({**_como_dict(checkin), "recomendacoes": recomendacoes})


def _como_dict(c: CheckinEnergia) -> dict:
    return {
        "id": c.id,
        "data": c.data,
        "horas_sono": c.horas_sono,
        "qualidade_sono": c.qualidade_sono,
        "energia": c.energia,
        "foco": c.foco,
        "estresse": c.estresse,
        "periodo_rende": c.periodo_rende,
        "pontuacao": c.pontuacao,
        "nivel": c.nivel,
    }


@router.get("/perguntas")
def perguntas(_: Usuario = Depends(usuario_atual)):
    return PERGUNTAS


@router.get("/checkin", response_model=Optional[CheckinOut])
def checkin_do_dia(
    data: Optional[date] = None,
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(usuario_atual),
):
    dia = data or date.today()
    checkin = db.scalar(
        select(CheckinEnergia).where(CheckinEnergia.usuario_id == usuario.id, CheckinEnergia.data == dia)
    )
    return _saida(db, usuario, checkin) if checkin else None


@router.post("/checkin", response_model=CheckinOut)
def responder(body: CheckinIn, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    dia = body.data or date.today()
    pontuacao = calcular_pontuacao(body.horas_sono, body.qualidade_sono, body.energia, body.foco, body.estresse)
    nivel = nivel_da_pontuacao(pontuacao)

    checkin = db.scalar(
        select(CheckinEnergia).where(CheckinEnergia.usuario_id == usuario.id, CheckinEnergia.data == dia)
    )
    if checkin is None:
        checkin = CheckinEnergia(usuario_id=usuario.id, data=dia)
        db.add(checkin)
    checkin.horas_sono = body.horas_sono
    checkin.qualidade_sono = body.qualidade_sono
    checkin.energia = body.energia
    checkin.foco = body.foco
    checkin.estresse = body.estresse
    checkin.periodo_rende = body.periodo_rende
    checkin.pontuacao = pontuacao
    checkin.nivel = nivel
    db.commit()
    db.refresh(checkin)
    return _saida(db, usuario, checkin)
