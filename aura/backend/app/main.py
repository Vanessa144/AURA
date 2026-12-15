from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .config import settings
from .database import engine
from .routers import agenda, atividades, auth, categorias, energia

# Garante que a coluna do Google Agenda exista no banco sem precisar apagar seus dados
try:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE usuarios ADD COLUMN google_calendar_token VARCHAR(1000)"))
except Exception:
    pass

app = FastAPI(title="AURA API", version="0.1.0", description="API do AURA – Organização Inteligente")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(categorias.router)
app.include_router(atividades.router)
app.include_router(energia.router)
app.include_router(agenda.router)


@app.get("/saude", tags=["infra"])
def saude():
    return {"status": "ok"}