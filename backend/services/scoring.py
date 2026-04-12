from datetime import datetime

DEFAULT_PESOS = {
    "gym_running": 25,
    "comer_bien": 20,
    "madrugar": 15,
    "rutina": 10,
    "intelectual": 30,
}

# Finanzas does NOT participate in daily score

RUTINA_ITEMS = [
    {"tipo": "no_bedrotting", "label": "No bedrotting"},
    {"tipo": "hacer_cama", "label": "Made bed"},
    {"tipo": "orden", "label": "Tidy up"},
    {"tipo": "higiene", "label": "Hygiene"},
    {"tipo": "no_doomscroll", "label": "No doomscrolling"},
]


def _score_gym(entries: list[dict], peso: int) -> int:
    return peso if len(entries) > 0 else 0


def _score_comer(entries: list[dict], peso: int) -> int:
    """Score based on healthy meals out of 3 expected (almuerzo, merienda, cena)."""
    if not entries:
        return 0
    sanas = sum(1 for e in entries if e.get("datos", {}).get("sana", False))
    return round((sanas / 3) * peso)


def _score_madrugar(entries: list[dict], meta: str, peso: int) -> int:
    if not entries:
        return 0
    hora_str = entries[0].get("datos", {}).get("hora", meta)
    hora_real = datetime.strptime(hora_str, "%H:%M")
    hora_meta = datetime.strptime(meta, "%H:%M")
    diff_min = (hora_real - hora_meta).total_seconds() / 60
    if diff_min <= 0:
        return peso
    # Lose points proportionally: 2 hours late = 0
    puntos_perdidos = diff_min / (120 / peso)
    return max(0, round(peso - puntos_perdidos))


def _score_rutina(entries: list[dict], peso: int) -> int:
    if not entries:
        return 0
    n_items = len(RUTINA_ITEMS)
    pts_per_item = peso / n_items
    score = 0
    for item in RUTINA_ITEMS:
        done = any(
            e.get("datos", {}).get("cumplido", False)
            for e in entries if e.get("tipo") == item["tipo"]
        )
        if done:
            score += pts_per_item
    return round(score)


def _score_intelectual(entries: list[dict], meta_horas: float, peso: int) -> int:
    if not entries:
        return 0
    total_horas = 0
    for e in entries:
        datos = e.get("datos", {})
        total_horas += datos.get("horas", 0)
        total_horas += datos.get("minutos", 0) / 60
    ratio = min(total_horas / meta_horas, 1.0) if meta_horas > 0 else 0
    return round(ratio * peso)


def calcular_score_diario(entries_por_cat: dict[str, list[dict]], config: dict) -> dict:
    pesos = {}
    for cat, default in DEFAULT_PESOS.items():
        pesos[cat] = config.get(f"peso_{cat}", default)

    scores = {}
    scores["gym_running"] = _score_gym(
        entries_por_cat.get("gym_running", []), pesos["gym_running"]
    )
    scores["comer_bien"] = _score_comer(
        entries_por_cat.get("comer_bien", []), pesos["comer_bien"]
    )
    scores["madrugar"] = _score_madrugar(
        entries_por_cat.get("madrugar", []),
        config.get("meta_hora_madrugar", "07:00"),
        pesos["madrugar"],
    )
    scores["rutina"] = _score_rutina(
        entries_por_cat.get("rutina", []), pesos["rutina"]
    )
    scores["intelectual"] = _score_intelectual(
        entries_por_cat.get("intelectual", []),
        config.get("meta_horas_intelectual", 4),
        pesos["intelectual"],
    )

    # X Mode (optional — only scores if enabled and has weight)
    x_mode = str(config.get("x_mode_enabled", "false")).lower() == "true"
    x_peso = config.get("peso_x_mode", 0)
    if x_mode and x_peso > 0:
        x_entries = entries_por_cat.get("x_mode", [])
        x_done = any(e.get("datos", {}).get("cumplido", False) for e in x_entries)
        scores["x_mode"] = x_peso if x_done else 0
        pesos["x_mode"] = x_peso

    return {
        "scores_por_categoria": scores,
        "score_total": sum(scores.values()),
        "pesos": pesos,
    }
