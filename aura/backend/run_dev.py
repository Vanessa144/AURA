"""Sobe a API do AURA em HTTPS para desenvolvimento.

Uso (dentro de backend/):  python run_dev.py
Antes, gere os certificados:  scripts/gerar-certificados.ps1  (ou .sh)
"""
import sys
from pathlib import Path

import uvicorn

CERT_DIR = Path(__file__).resolve().parent.parent / "certs"
KEY = CERT_DIR / "localhost-key.pem"
CERT = CERT_DIR / "localhost.pem"

if not (KEY.exists() and CERT.exists()):
    sys.exit(
        "Certificados HTTPS não encontrados em 'certs/'.\n"
        "Rode scripts/gerar-certificados.ps1 (Windows) ou "
        "scripts/gerar-certificados.sh (Linux/macOS)."
    )

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        ssl_keyfile=str(KEY),
        ssl_certfile=str(CERT),
    )
