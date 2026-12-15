from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import usuario_atual
from ..models import Atividade, Usuario
from ..servicos_agenda import criar_evento_google_agenda

router = APIRouter(prefix="/agenda", tags=["google-agenda"])

class TokenAgendaIn(BaseModel):
    access_token: str

@router.post("/conectar")
def conectar_agenda(body: TokenAgendaIn, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    usuario.google_calendar_token = body.access_token
    db.commit()
    return {"conectado": True}

@router.post("/sincronizar/{atividade_id}")
def sincronizar_atividade(atividade_id: int, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    if not usuario.google_calendar_token:
        raise HTTPException(400, "Conecte seu Google Agenda primeiro na aba Perfil.")

    atv = db.get(Atividade, atividade_id)
    if not atv or atv.usuario_id != usuario.id:
        raise HTTPException(404, "Atividade não encontrada.")

    try:
        link = criar_evento_google_agenda(
            token=usuario.google_calendar_token,
            titulo=atv.titulo,
            descricao=atv.descricao,
            data_str=atv.data.isoformat(),
            hora_inicio=atv.hora_inicio.strftime("%H:%M") if atv.hora_inicio else None,
            hora_fim=atv.hora_fim.strftime("%H:%M") if atv.hora_fim else None,
        )
        return {"ok": True, "link": link}
    except Exception:
        raise HTTPException(401, "Sessão do Google Agenda expirada. Reconecte no Perfil.")