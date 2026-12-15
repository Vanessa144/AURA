"""Gera um certificado HTTPS autoassinado para desenvolvimento.

Cria certs/localhost.pem e certs/localhost-key.pem (os arquivos que o
backend/run_dev.py procura). Usa a biblioteca `cryptography`, que já está no
requirements.txt.

Uso (na pasta raiz do projeto, com o .venv do backend ativado):
    python scripts/gerar_certificados.py            # não sobrescreve se já existir
    python scripts/gerar_certificados.py --forcar   # gera de novo
"""
import sys
from datetime import datetime, timedelta, timezone
from ipaddress import ip_address
from pathlib import Path

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID

DESTINO = Path(__file__).resolve().parent.parent / "certs"
CERT = DESTINO / "localhost.pem"
CHAVE = DESTINO / "localhost-key.pem"


def main() -> None:
    if CERT.exists() and CHAVE.exists() and "--forcar" not in sys.argv:
        print(f"Certificados já existem em {DESTINO}. Use --forcar para gerar de novo.")
        return

    DESTINO.mkdir(exist_ok=True)
    chave = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    nome = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "localhost")])
    agora = datetime.now(timezone.utc)

    cert = (
        x509.CertificateBuilder()
        .subject_name(nome)
        .issuer_name(nome)
        .public_key(chave.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(agora - timedelta(days=1))
        .not_valid_after(agora + timedelta(days=825))
        .add_extension(
            x509.SubjectAlternativeName([x509.DNSName("localhost"), x509.IPAddress(ip_address("127.0.0.1"))]),
            critical=False,
        )
        .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
        .sign(chave, hashes.SHA256())
    )

    CHAVE.write_bytes(
        chave.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.TraditionalOpenSSL,
            serialization.NoEncryption(),
        )
    )
    CERT.write_bytes(cert.public_bytes(serialization.Encoding.PEM))
    print(f"Certificados gerados em {DESTINO}")


if __name__ == "__main__":
    main()
