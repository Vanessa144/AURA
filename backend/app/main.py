
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.auth import router as auth_router

app = FastAPI(
    title="AURA - Organização Inteligente",
    description="API do sistema AURA",
    version="1.0.0"
)

# Permite a comunicação com o React
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registra as rotas
app.include_router(auth_router)


@app.get("/")
def home():
    return {
        "mensagem": "Bem-vinda à API AURA!",
        "status": "online"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "AURA"
    }
