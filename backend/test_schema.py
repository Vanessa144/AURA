
from sqlalchemy import inspect
from app.database import engine

inspector = inspect(engine)

print("Tabelas encontradas:", inspector.get_table_names())

print("\nColunas da tabela usuarios:")

for coluna in inspector.get_columns("usuarios"):
    print(
        f"{coluna['name']} | "
        f"{coluna['type']} | "
        f"Permite nulo: {coluna['nullable']}"
    )

print("\nChave primária:")
print(inspector.get_pk_constraint("usuarios"))

print("\nRestrições únicas:")
print(inspector.get_unique_constraints("usuarios"))
