"""Regras do check-in de nível de energia (RF010, RF011 e RF012).

O documento de requisitos NÃO define as perguntas nem os critérios de
recomendação (ficaram como "ainda não especificados"). Os valores abaixo são
uma proposta inicial, concentrada neste arquivo para o grupo ajustar.
"""
from datetime import time

PERGUNTAS = [
    {
        "id": "horas_sono",
        "texto": "Quantas horas você dormiu esta noite?",
        "tipo": "numero",
        "min": 0,
        "max": 14,
        "passo": 0.5,
        "unidade": "horas",
    },
    {
        "id": "qualidade_sono",
        "texto": "Como foi a qualidade do seu sono?",
        "tipo": "escala",
        "rotulos": ["Muito ruim", "Ruim", "Regular", "Boa", "Ótima"],
    },
    {
        "id": "energia",
        "texto": "Como está a sua energia física agora?",
        "tipo": "escala",
        "rotulos": ["Muito baixa", "Baixa", "Média", "Boa", "Muito boa"],
    },
    {
        "id": "foco",
        "texto": "Como está a sua capacidade de concentração hoje?",
        "tipo": "escala",
        "rotulos": ["Muito dispersa", "Dispersa", "Razoável", "Boa", "Muito focada"],
    },
    {
        "id": "estresse",
        "texto": "Qual é o seu nível de estresse ou ansiedade hoje?",
        "tipo": "escala",
        "rotulos": ["Nenhum", "Baixo", "Moderado", "Alto", "Muito alto"],
    },
    {
        "id": "periodo_rende",
        "texto": "Em qual período do dia você costuma render mais?",
        "tipo": "opcoes",
        "opcoes": [
            {"valor": "manha", "rotulo": "Manhã"},
            {"valor": "tarde", "rotulo": "Tarde"},
            {"valor": "noite", "rotulo": "Noite"},
        ],
    },
]

# Janelas (em minutos desde 00:00) em que sugerimos estudar.
JANELAS = {"manha": (8 * 60, 12 * 60), "tarde": (13 * 60, 18 * 60), "noite": (19 * 60, 22 * 60)}
ORDEM_PERIODOS = ["manha", "tarde", "noite"]

# Parâmetros por nível de energia.
PERFIS = {
    "baixa": {"max_tarefas": 3, "estudo_min": 60, "bloco_min": 30, "foco_min": 25, "pausa_min": 10},
    "media": {"max_tarefas": 5, "estudo_min": 120, "bloco_min": 45, "foco_min": 40, "pausa_min": 10},
    "alta": {"max_tarefas": 7, "estudo_min": 180, "bloco_min": 60, "foco_min": 50, "pausa_min": 10},
}

MENSAGENS = {
    "baixa": "Hoje seu corpo pede cuidado. Priorize o essencial, faça blocos curtos e proteja suas pausas.",
    "media": "Você tem energia para um dia equilibrado. Alterne foco e descanso e siga no seu ritmo.",
    "alta": "Você está com boa disposição. Aproveite para as tarefas que exigem mais concentração.",
}

BLOCO_MINIMO = 25  # não sugerimos blocos menores que isso


def calcular_pontuacao(horas_sono: float, qualidade_sono: int, energia: int, foco: int, estresse: int) -> int:
    """Pontuação de 0 a 100. Pesos: sono 25%, qualidade 15%, energia 25%, foco 20%, estresse 15%."""
    sono = min(horas_sono, 8) / 8
    if horas_sono > 10:  # dormir demais também não conta como descanso ideal
        sono = 0.8
    qualidade = (qualidade_sono - 1) / 4
    en = (energia - 1) / 4
    fo = (foco - 1) / 4
    es = (5 - estresse) / 4  # estresse alto reduz a pontuação
    total = 0.25 * sono + 0.15 * qualidade + 0.25 * en + 0.20 * fo + 0.15 * es
    return round(total * 100)


def nivel_da_pontuacao(pontuacao: int) -> str:
    if pontuacao < 40:
        return "baixa"
    if pontuacao < 70:
        return "media"
    return "alta"


def _minutos(t: time) -> int:
    return t.hour * 60 + t.minute


def _fmt(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"


def _intervalos_livres(ini: int, fim: int, ocupados: list[tuple[int, int]]) -> list[tuple[int, int]]:
    livres: list[tuple[int, int]] = []
    cursor = ini
    for a, b in sorted(ocupados):
        if b <= cursor:
            continue
        if a >= fim:
            break
        if a > cursor:
            livres.append((cursor, min(a, fim)))
        cursor = max(cursor, b)
    if cursor < fim:
        livres.append((cursor, fim))
    return livres


def sugerir_horarios_estudo(periodo: str, nivel: str, ocupados: list[tuple[int, int]]) -> list[dict]:
    """Começa pelo período em que a usuária rende mais e cai para os demais se faltar espaço livre."""
    perfil = PERFIS[nivel]
    restante = perfil["estudo_min"]
    ordem = [periodo] + [p for p in ORDEM_PERIODOS if p != periodo]
    sugestoes: list[dict] = []

    for per in ordem:
        ini, fim = JANELAS[per]
        for a, b in _intervalos_livres(ini, fim, ocupados):
            cursor = a
            while restante > 0 and len(sugestoes) < 3 and b - cursor >= BLOCO_MINIMO:
                dur = min(perfil["bloco_min"], restante, b - cursor)
                sugestoes.append({"inicio": _fmt(cursor), "fim": _fmt(cursor + dur), "periodo": per})
                restante -= dur
                cursor += dur + perfil["pausa_min"]
        if restante <= 0 or len(sugestoes) >= 3:
            break
    return sugestoes


def montar_recomendacoes(periodo: str, nivel: str, atividades_do_dia: list) -> dict:
    perfil = PERFIS[nivel]
    ocupados = [
        (_minutos(a.hora_inicio), _minutos(a.hora_fim))
        for a in atividades_do_dia
        if a.hora_inicio is not None and a.hora_fim is not None
    ]
    pendentes = sum(1 for a in atividades_do_dia if a.status != "feito")
    horarios = sugerir_horarios_estudo(periodo, nivel, ocupados)
    return {
        "max_tarefas": perfil["max_tarefas"],
        "tarefas_pendentes": pendentes,
        "tarefas_acima_do_ideal": max(0, pendentes - perfil["max_tarefas"]),
        "horarios_estudo": horarios,
        "minutos_estudo_sugeridos": perfil["estudo_min"],
        "foco_minutos": perfil["foco_min"],
        "pausa_minutos": perfil["pausa_min"],
        "mensagem": MENSAGENS[nivel],
    }
