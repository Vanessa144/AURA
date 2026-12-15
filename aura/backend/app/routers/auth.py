from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.transport import requests as g_requests
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import usuario_atual
from ..models import Usuario
from ..schemas import GoogleIn, LoginIn, PerfilIn, RegistroIn, TokenOut, UsuarioOut
from ..security import criar_token, hash_senha, verificar_senha

router = APIRouter(prefix="/auth", tags=["autenticação"])


def _resposta(usuario: Usuario) -> TokenOut:
    return TokenOut(access_token=criar_token(usuario.id), usuario=UsuarioOut.model_validate(usuario))


@router.post("/registro", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def registrar(body: RegistroIn, db: Session = Depends(get_db)):
    if db.scalar(select(Usuario).where(Usuario.email == body.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este e-mail.")
    usuario = Usuario(nome=body.nome, email=body.email, senha_hash=hash_senha(body.senha))
    db.add(usuario)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este e-mail.")
    db.refresh(usuario)
    return _resposta(usuario)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    usuario = db.scalar(select(Usuario).where(Usuario.email == body.email))
    if usuario is None or usuario.senha_hash is None:
        # Mesma mensagem para e-mail inexistente e conta só-Google (não revela qual é o caso).
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    if not verificar_senha(usuario.senha_hash, body.senha):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    return _resposta(usuario)


@router.post("/google", response_model=TokenOut)
def login_google(body: GoogleIn, db: Session = Depends(get_db)):
    if not settings.google_client_id:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Login com Google não configurado (GOOGLE_CLIENT_ID).")
    try:
        info = id_token.verify_oauth2_token(
            body.credential,
            g_requests.Request(),
            settings.google_client_id,
            clock_skew_in_seconds=10,
        )
    except ValueError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credencial do Google inválida.")

    if not info.get("email_verified"):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "O e-mail da conta Google não está verificado.")

    sub = info["sub"]
    email = info["email"].strip().lower()
    nome = info.get("name") or email.split("@")[0]
    avatar = info.get("picture")

    usuario = db.scalar(select(Usuario).where(Usuario.google_sub == sub))
    if usuario is None:
        usuario = db.scalar(select(Usuario).where(Usuario.email == email))
        if usuario is None:
            usuario = Usuario(nome=nome, email=email, google_sub=sub, avatar_url=avatar)
            db.add(usuario)
        else:
            # Conta criada com e-mail/senha: vincula ao Google (e-mail já verificado pelo Google).
            usuario.google_sub = sub
            if avatar and not usuario.avatar_url:
                usuario.avatar_url = avatar
        db.commit()
        db.refresh(usuario)
    return _resposta(usuario)


@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(usuario_atual)):
    return usuario


@router.put("/me", response_model=UsuarioOut)
def atualizar_perfil(body: PerfilIn, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    usuario.nome = body.nome
    db.commit()
    db.refresh(usuario)
    return usuario

import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.transport import requests as g_requests
from google.oauth2 import id_token
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import usuario_atual
from ..models import Usuario
from ..schemas import (
    EsqueciSenhaIn,
    EsqueciSenhaOut,
    GoogleIn,
    LoginIn,
    PerfilIn,
    RedefinirSenhaIn,
    RegistroIn,
    TokenOut,
    UsuarioOut,
)
from ..security import criar_token, hash_senha, verificar_senha

router = APIRouter(prefix="/auth", tags=["autenticação"])

# Armazena códigos temporários em memória: {email: (codigo, expira_em)}
_codigos_recuperacao: dict[str, tuple[str, datetime]] = {}


def _resposta(usuario: Usuario) -> TokenOut:
    return TokenOut(access_token=criar_token(usuario.id), usuario=UsuarioOut.model_validate(usuario))


@router.post("/registro", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def registrar(body: RegistroIn, db: Session = Depends(get_db)):
    if db.scalar(select(Usuario).where(Usuario.email == body.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este e-mail.")
    usuario = Usuario(nome=body.nome, email=body.email, senha_hash=hash_senha(body.senha))
    db.add(usuario)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Já existe uma conta com este e-mail.")
    db.refresh(usuario)
    return _resposta(usuario)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    usuario = db.scalar(select(Usuario).where(Usuario.email == body.email))
    if usuario is None or usuario.senha_hash is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    if not verificar_senha(usuario.senha_hash, body.senha):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    return _resposta(usuario)


@router.post("/esqueci-senha", response_model=EsqueciSenhaOut)
def esqueci_senha(body: EsqueciSenhaIn, db: Session = Depends(get_db)):
    usuario = db.scalar(select(Usuario).where(Usuario.email == body.email))
    if usuario is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Nenhuma conta encontrada com este e-mail.")

    codigo = f"{secrets.randbelow(1000000):06d}"
    expira_em = datetime.now(timezone.utc) + timedelta(minutes=15)
    _codigos_recuperacao[body.email] = (codigo, expira_em)

    print(f"[AURA] Código de recuperação para {body.email}: {codigo}")
    return EsqueciSenhaOut(
        mensagem="Código de verificação gerado! Confira abaixo para redefinir sua senha.",
        codigo_debug=codigo,
    )


@router.post("/redefinir-senha", response_model=TokenOut)
def redefinir_senha(body: RedefinirSenhaIn, db: Session = Depends(get_db)):
    registro = _codigos_recuperacao.get(body.email)
    if not registro:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Solicite um novo código de recuperação.")

    codigo_salvo, expira_em = registro
    if datetime.now(timezone.utc) > expira_em:
        _codigos_recuperacao.pop(body.email, None)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "O código expirou. Solicite um novo.")

    if not secrets.compare_digest(codigo_salvo, body.codigo.strip()):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Código de verificação inválido.")

    usuario = db.scalar(select(Usuario).where(Usuario.email == body.email))
    if usuario is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Usuário não encontrado.")

    usuario.senha_hash = hash_senha(body.nova_senha)
    db.commit()
    db.refresh(usuario)
    _codigos_recuperacao.pop(body.email, None)
    return _resposta(usuario)


@router.post("/google", response_model=TokenOut)
def login_google(body: GoogleIn, db: Session = Depends(get_db)):
    if not settings.google_client_id:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Login com Google não configurado (GOOGLE_CLIENT_ID).")
    try:
        info = id_token.verify_oauth2_token(
            body.credential,
            g_requests.Request(),
            settings.google_client_id,
            clock_skew_in_seconds=10,
        )
    except ValueError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Credencial do Google inválida.")

    if not info.get("email_verified"):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "O e-mail da conta Google não está verificado.")

    sub = info["sub"]
    email = info["email"].strip().lower()
    nome = info.get("name") or email.split("@")[0]
    avatar = info.get("picture")

    usuario = db.scalar(select(Usuario).where(Usuario.google_sub == sub))
    if usuario is None:
        usuario = db.scalar(select(Usuario).where(Usuario.email == email))
        if usuario is None:
            usuario = Usuario(nome=nome, email=email, google_sub=sub, avatar_url=avatar)
            db.add(usuario)
        else:
            usuario.google_sub = sub
            if avatar and not usuario.avatar_url:
                usuario.avatar_url = avatar
        db.commit()
        db.refresh(usuario)
    return _resposta(usuario)


@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(usuario_atual)):
    return usuario


@router.put("/me", response_model=UsuarioOut)
def atualizar_perfil(body: PerfilIn, db: Session = Depends(get_db), usuario: Usuario = Depends(usuario_atual)):
    usuario.nome = body.nome
    db.commit()
    db.refresh(usuario)
    return usuario