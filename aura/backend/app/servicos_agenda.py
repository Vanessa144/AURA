from datetime import datetime, timedelta
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

def criar_evento_google_agenda(
    token: str,
    titulo: str,
    descricao: str | None,
    data_str: str,
    hora_inicio: str | None,
    hora_fim: str | None,
    minutos_lembrete: int = 15,
):
    creds = Credentials(token=token)
    service = build("calendar", "v3", credentials=creds)

    if hora_inicio:
        inicio_dt = f"{data_str}T{hora_inicio}:00"
        if not hora_fim:
            h, m = map(int, hora_inicio.split(":"))
            dt_fim = datetime(2000, 1, 1, h, m) + timedelta(hours=1)
            hora_fim = dt_fim.strftime("%H:%M")
        fim_dt = f"{data_str}T{hora_fim}:00"

        evento = {
            "summary": f"[AURA] {titulo}",
            "description": descricao or "Atividade criada pelo AURA.",
            "start": {"dateTime": inicio_dt, "timeZone": "America/Fortaleza"},
            "end": {"dateTime": fim_dt, "timeZone": "America/Fortaleza"},
            "reminders": {
                "useDefault": False,
                "overrides": [
                    {"method": "popup", "minutes": minutos_lembrete},
                    {"method": "email", "minutes": 30},
                ],
            },
        }
    else:
        # Evento de dia inteiro se não tiver horário
        evento = {
            "summary": f"[AURA] {titulo}",
            "description": descricao or "Atividade criada pelo AURA.",
            "start": {"date": data_str},
            "end": {"date": data_str},
            "reminders": {
                "useDefault": False,
                "overrides": [{"method": "popup", "minutes": 540}], # 9h da manhã
            },
        }

    criado = service.events().insert(calendarId="primary", body=evento).execute()
    return criado.get("htmlLink")