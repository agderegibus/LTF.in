from datetime import datetime

CATEGORIAS = {
    "gym_running": {"peso": 20},
    "comer_bien": {"peso": 20},
    "madrugar": {"peso": 20},
    "rutina": {"peso": 15},
    "intelectual": {"peso": 25},
}

# Finanzas NO participa del score diario — es un módulo tracker separado


def _score_gym(entries: list[dict]) -> int:
    return 20 if len(entries) > 0 else 0


def _score_comer(entries: list[dict]) -> int:
    if not entries:
        return 0
    total = len(entries)
    sanas = sum(1 for e in entries if e.get("datos", {}).get("sana", False))
    return round((sanas / total) * 20)


def _score_madrugar(entries: list[dict], meta: str) -> int:
    if not entries:
        return 0
    hora_str = entries[0].get("datos", {}).get("hora", meta)
    hora_real = datetime.strptime(hora_str, "%H:%M")
    hora_meta = datetime.strptime(meta, "%H:%M")
    diff_min = (hora_real - hora_meta).total_seconds() / 60
    if diff_min <= 0:
        return 20
    puntos_perdidos = diff_min / 6  # pierde 1 pt cada 6 min tarde
    return max(0, round(20 - puntos_perdidos))


RUTINA_ITEMS = [
    {"tipo": "no_bedrotting", "label": "No bedrotting", "pts": 3},
    {"tipo": "hacer_cama", "label": "Made bed", "pts": 3},
    {"tipo": "orden", "label": "Tidy up", "pts": 3},
    {"tipo": "higiene", "label": "Hygiene", "pts": 3},
    {"tipo": "no_doomscroll", "label": "No doomscrolling", "pts": 3},
]


def _score_rutina(entries: list[dict]) -> int:
    """Rutina: 5 sub-items × 3 pts = 15."""
    if not entries:
        return 0
    score = 0
    for item in RUTINA_ITEMS:
        done = any(
            e.get("datos", {}).get("cumplido", False)
            for e in entries if e.get("tipo") == item["tipo"]
        )
        if done:
            score += item["pts"]
    return score


def _score_intelectual(entries: list[dict], meta_horas: float) -> int:
    """Intelectual: suma horas de maestria + programar + aprender + leer."""
    if not entries:
        return 0
    total_horas = 0
    for e in entries:
        datos = e.get("datos", {})
        total_horas += datos.get("horas", 0)
        total_horas += datos.get("minutos", 0) / 60
    ratio = min(total_horas / meta_horas, 1.0) if meta_horas > 0 else 0
    return round(ratio * 25)


def calcular_score_diario(entries_por_cat: dict[str, list[dict]], config: dict) -> dict:
    scores = {}
    scores["gym_running"] = _score_gym(entries_por_cat.get("gym_running", []))
    scores["comer_bien"] = _score_comer(entries_por_cat.get("comer_bien", []))
    scores["madrugar"] = _score_madrugar(
        entries_por_cat.get("madrugar", []),
        config.get("meta_hora_madrugar", "07:00"),
    )
    scores["rutina"] = _score_rutina(entries_por_cat.get("rutina", []))
    scores["intelectual"] = _score_intelectual(
        entries_por_cat.get("intelectual", []),
        config.get("meta_horas_intelectual", 4),
    )

    return {
        "scores_por_categoria": scores,
        "score_total": sum(scores.values()),
    }
