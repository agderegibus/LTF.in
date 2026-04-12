from datetime import datetime

CATEGORIAS = {
    "gym_running": {"peso": 15},
    "comer_bien": {"peso": 15},
    "madrugar": {"peso": 15},
    "rutina": {"peso": 10},
    "maestria": {"peso": 15},
    "programar": {"peso": 15},
    "aprender": {"peso": 10},
    "finanzas": {"peso": 5},
}


def _score_gym(entries: list[dict]) -> int:
    return 15 if len(entries) > 0 else 0


def _score_comer(entries: list[dict]) -> int:
    if not entries:
        return 0
    total = len(entries)
    sanas = sum(1 for e in entries if e.get("datos", {}).get("sana", False))
    return round((sanas / total) * 15)


def _score_madrugar(entries: list[dict], meta: str) -> int:
    if not entries:
        return 0
    hora_str = entries[0].get("datos", {}).get("hora", meta)
    hora_real = datetime.strptime(hora_str, "%H:%M")
    hora_meta = datetime.strptime(meta, "%H:%M")
    diff_min = (hora_real - hora_meta).total_seconds() / 60
    if diff_min <= 0:
        return 15
    puntos_perdidos = diff_min / 8
    return max(0, round(15 - puntos_perdidos))


def _score_rutina(entries: list[dict]) -> int:
    """Rutina tiene sub-items: no_bedrotting y hacer_cama. 5 pts cada uno."""
    if not entries:
        return 0
    no_bedrot = any(
        e.get("datos", {}).get("cumplido", False)
        for e in entries if e.get("tipo") == "no_bedrotting"
    )
    hizo_cama = any(
        e.get("datos", {}).get("cumplido", False)
        for e in entries if e.get("tipo") == "hacer_cama"
    )
    return (5 if no_bedrot else 0) + (5 if hizo_cama else 0)


def _score_horas(entries: list[dict], meta_horas: float, peso: int) -> int:
    if not entries:
        return 0
    total_horas = sum(e.get("datos", {}).get("horas", 0) for e in entries)
    ratio = min(total_horas / meta_horas, 1.0) if meta_horas > 0 else 0
    return round(ratio * peso)


def _score_aprender(entries: list[dict]) -> int:
    if not entries:
        return 0
    total_min = sum(e.get("datos", {}).get("minutos", 0) for e in entries)
    total_min += sum(e.get("datos", {}).get("horas", 0) * 60 for e in entries)
    if total_min >= 30:
        return 10
    if total_min >= 15:
        return 5
    return 0


def _score_finanzas(entries: list[dict], presupuesto: float) -> int:
    # Sin entries = no registrado aún → 0 puntos (no se puede acreditar lo no trackeado)
    if not entries:
        return 0
    total_gasto = sum(e.get("datos", {}).get("monto", 0) for e in entries)
    return 5 if total_gasto <= presupuesto else 0


def calcular_score_diario(entries_por_cat: dict[str, list[dict]], config: dict) -> dict:
    scores = {}
    scores["gym_running"] = _score_gym(entries_por_cat.get("gym_running", []))
    scores["comer_bien"] = _score_comer(entries_por_cat.get("comer_bien", []))
    scores["madrugar"] = _score_madrugar(
        entries_por_cat.get("madrugar", []),
        config.get("meta_hora_madrugar", "07:00"),
    )
    scores["rutina"] = _score_rutina(entries_por_cat.get("rutina", []))
    scores["maestria"] = _score_horas(
        entries_por_cat.get("maestria", []),
        config.get("meta_horas_maestria", 2),
        15,
    )
    scores["programar"] = _score_horas(
        entries_por_cat.get("programar", []),
        config.get("meta_horas_programar", 2),
        15,
    )
    scores["aprender"] = _score_aprender(entries_por_cat.get("aprender", []))
    scores["finanzas"] = _score_finanzas(
        entries_por_cat.get("finanzas", []),
        config.get("presupuesto_diario", 20000),
    )

    return {
        "scores_por_categoria": scores,
        "score_total": sum(scores.values()),
    }
