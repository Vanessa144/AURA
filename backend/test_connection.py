
from sqlalchemy import text
from app.database import engine

try:
    with engine.connect() as connection:
        database = connection.execute(
            text("SELECT DATABASE()")
        ).scalar_one()

        print("Conexão com MySQL realizada com sucesso!")
        print(f"Banco conectado: {database}")

except Exception as error:
    print("Não foi possível conectar ao MySQL.")
    print(f"Erro: {error}")
