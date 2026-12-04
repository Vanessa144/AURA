
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.dependencies import get_db, get_current_user
from app.models.usuario import Usuario
from app.schemas.usuario import (
    UsuarioCreate,
    UsuarioLogin,
    UsuarioResponse,
    TokenResponse


)
from app.security import (
    hash_password,
    verify_password,
    create_access_token
)

router = APIRouter(
    prefix="/auth",
    tags=["Autenticação"]
)
from app.schemas.usuario import GoogleLoginRequest

from app.security import verify_google_id_token


# =====================================
# CADASTRO
# =====================================

@router.post(
    "/register",
    response_model=UsuarioResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    dados: UsuarioCreate,
    db: Session = Depends(get_db)
):
    email = str(dados.email).strip().lower()
    nome = dados.nome_completo.strip()

    if not nome:
        raise HTTPException(
            status_code=422,
            detail="O nome completo é obrigatório."
        )

    usuario_existente = db.query(Usuario).filter(
        Usuario.email == email
    ).first()

    if usuario_existente:
        raise HTTPException(
            status_code=409,
            detail="Este e-mail já possui uma conta cadastrada."
        )

    novo_usuario = Usuario(
        nome_completo=nome,
        email=email,
        senha_hash=hash_password(dados.senha),
        google_sub=None
    )

    try:
        db.add(novo_usuario)
        db.commit()
        db.refresh(novo_usuario)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Não foi possível cadastrar. Verifique os dados."
        )

    return novo_usuario


# =====================================
# LOGIN
# =====================================

@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    dados: UsuarioLogin,
    db: Session = Depends(get_db)
):
    email = str(dados.email).strip().lower()

    usuario = db.query(Usuario).filter(
        Usuario.email == email
    ).first()

    if (
        usuario is None
        or usuario.senha_hash is None
        or not verify_password(dados.senha, usuario.senha_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    access_token = create_access_token(usuario.id_usuario)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer"
    )


# =====================================
# CONSULTAR USUÁRIA AUTENTICADA
# =====================================

@router.get(
    "/me",
    response_model=UsuarioResponse
)
def get_me(
    current_user: Usuario = Depends(get_current_user)
):
    return current_user


# =====================================
# LOGIN E CADASTRO COM GOOGLE
# =====================================

@router.post(
    "/google",
    response_model=TokenResponse
)
def login_google(
    dados: GoogleLoginRequest,
    db: Session = Depends(get_db)
):
    # Valida a identidade diretamente com o Google
    google_user = verify_google_id_token(dados.id_token)

    if not google_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credencial Google inválida ou expirada."
        )

    # Recupera os dados verificados pelo Google
    google_sub = google_user["sub"]
    email = google_user["email"].strip().lower()
    nome = google_user.get("name", "").strip()

    if not nome or len(nome) > 150:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O Google não forneceu um nome válido."
        )

    # Procura primeiro pela identidade Google
    usuario = db.query(Usuario).filter(
        Usuario.google_sub == google_sub
    ).first()

    # Caso a identidade Google já esteja vinculada
    if usuario:
        pass

    else:
        # Procura uma conta tradicional com o mesmo e-mail
        usuario = db.query(Usuario).filter(
            Usuario.email == email
        ).first()

        if usuario:
            # Não permite vincular outra identidade Google
            if (
                usuario.google_sub is not None
                and usuario.google_sub != google_sub
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Este e-mail já está vinculado a outra conta Google."
                )

            # Vincula o Google à conta existente
            usuario.google_sub = google_sub

        else:
            # Cria uma nova conta utilizando os dados verificados
            usuario = Usuario(
                nome_completo=nome,
                email=email,
                senha_hash=None,
                google_sub=google_sub
            )

            db.add(usuario)

        try:
            db.commit()
            db.refresh(usuario)

        except IntegrityError:
            db.rollback()

            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Não foi possível concluir a autenticação. Tente novamente."
            )

    # Emite o JWT próprio do AURA
    access_token = create_access_token(usuario.id_usuario)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer"
    )

