# AURA – Organização Inteligente

Front-end React (Vite) + API FastAPI + MySQL. Login com e-mail/senha (hash Argon2) e com Google.
Tela inicial no tema creme/terracota e página "Meu perfil" (ver e editar o nome).

```
AURA-atualizado/
├── backend/            FastAPI (app/main.py é o ponto de entrada)
├── database/schema.sql criação do banco MySQL
├── frontend/           React + Vite
├── scripts/gerar_certificados.py   gera o certificado HTTPS de desenvolvimento
└── certs/              (criada pelo script acima)
```

## 1. Banco de dados

```
mysql -u root -p < database/schema.sql
```

(ou abra `database/schema.sql` no MySQL Workbench e execute tudo)

## 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env      # preencha DATABASE_URL, JWT_SECRET e GOOGLE_CLIENT_ID
cd ..
python scripts/gerar_certificados.py   # só na primeira vez
cd backend
python run_dev.py
```

Teste: abra https://127.0.0.1:8000/saude (o navegador avisa do certificado; é normal) e deve aparecer `{"status":"ok"}`.
Documentação da API: https://127.0.0.1:8000/docs

> Nunca copie a pasta `.venv` de um computador para outro: crie uma nova com os comandos acima.

## 3. Frontend

```
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173** (use sempre `localhost`, não `127.0.0.1`).

O frontend chama a API em `/api` e o Vite repassa ao backend em `https://127.0.0.1:8000`,
aceitando o certificado autoassinado. Por isso **não** é preciso o navegador confiar no certificado.
O `frontend/.env` já traz o `VITE_GOOGLE_CLIENT_ID`. Não defina `VITE_API_URL`.

## Login com Google

No Google Cloud Console → APIs e serviços → Credenciais → seu **ID do cliente OAuth** (Aplicativo da Web),
em **Origens JavaScript autorizadas** adicione as duas:

```
http://localhost
http://localhost:5173
```

O mesmo Client ID vai em `GOOGLE_CLIENT_ID` (backend/.env) e `VITE_GOOGLE_CLIENT_ID` (frontend/.env).
Depois de salvar, o Google pode levar alguns minutos para valer.

## Endpoints

| Método | Rota | Requisito |
|---|---|---|
| POST | `/auth/registro`, `/auth/login`, `/auth/google` | RF001, RF002 |
| GET / PUT | `/auth/me` (ver e editar perfil) | |
| GET | `/categorias` | RF009 |
| GET | `/atividades?data=&categoria_id=&status=` | RF003 |
| POST / PUT / DELETE | `/atividades`, `/atividades/{id}` | RF004–RF007 |
| PATCH | `/atividades/{id}/status` (`a_fazer`/`fazendo`/`feito`) | RF008 |
| GET | `/energia/perguntas` | RF010 |
| GET / POST | `/energia/checkin` | RF010–RF012 |

## Nível de energia (proposta, ajustável)

As perguntas e critérios estão em `backend/app/servicos_energia.py` (o documento de requisitos não os define):
6 perguntas → pontuação 0–100 → nível baixa/média/alta → limite de tarefas (3/5/7), horários de estudo livres na
agenda e tempo de foco/pausa. São heurísticas do grupo, não vêm de fonte científica.

## Problemas comuns

| Erro | Causa e solução |
|---|---|
| `Access denied for user ...` | `DATABASE_URL` do `backend/.env` com usuário/senha errados. Reinicie o backend depois de editar o `.env`. |
| `Unknown database 'aura'` / `Table ... doesn't exist` | Falta executar o `database/schema.sql`. |
| `ImportError ... pydantic_core` | `.venv` copiada de outro computador. Apague e recrie. |
| `Certificados HTTPS não encontrados` | Rode `python scripts/gerar_certificados.py` na raiz do projeto. |
| `The given origin is not allowed for the given client ID` | Cadastre `http://localhost` e `http://localhost:5173` no Google Cloud (acima). |

Fora do escopo: planejamento financeiro (conforme o documento) e recuperação de senha.
