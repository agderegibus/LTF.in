from backend.services.scoring import calcular_score_diario, DEFAULT_PESOS

CONFIG = {
    "meta_hora_madrugar": "07:00",
    "meta_horas_intelectual": 4,
    "peso_gym_running": 20,
    "peso_comer_bien": 20,
    "peso_madrugar": 20,
    "peso_rutina": 15,
    "peso_intelectual": 25,
}


def test_score_dia_perfecto():
    entries_por_cat = {
        "gym_running": [{"tipo": "running", "datos": {"km": 5}}],
        "comer_bien": [
            {"tipo": "almuerzo", "datos": {"sana": True}},
            {"tipo": "merienda", "datos": {"sana": True}},
            {"tipo": "cena", "datos": {"sana": True}},
        ],
        "madrugar": [{"tipo": "hora", "datos": {"hora": "06:30"}}],
        "rutina": [
            {"tipo": "no_bedrotting", "datos": {"cumplido": True}},
            {"tipo": "hacer_cama", "datos": {"cumplido": True}},
            {"tipo": "orden", "datos": {"cumplido": True}},
            {"tipo": "higiene", "datos": {"cumplido": True}},
            {"tipo": "no_doomscroll", "datos": {"cumplido": True}},
        ],
        "intelectual": [
            {"tipo": "maestria", "datos": {"horas": 2}},
            {"tipo": "programar", "datos": {"horas": 1.5}},
            {"tipo": "leer", "datos": {"minutos": 30}},
        ],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    assert resultado["score_total"] == 100


def test_score_dia_vacio():
    resultado = calcular_score_diario({}, CONFIG)
    assert resultado["score_total"] == 0


def test_score_madrugar_tarde():
    entries_por_cat = {
        "madrugar": [{"tipo": "hora", "datos": {"hora": "08:00"}}],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    # 60 min tarde / 6 min por punto = 10 puntos perdidos → 20 - 10 = 10
    assert resultado["scores_por_categoria"]["madrugar"] == 10


def test_score_madrugar_muy_tarde():
    entries_por_cat = {
        "madrugar": [{"tipo": "hora", "datos": {"hora": "11:00"}}],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    assert resultado["scores_por_categoria"]["madrugar"] == 0


def test_score_rutina_parcial():
    entries_por_cat = {
        "rutina": [
            {"tipo": "no_bedrotting", "datos": {"cumplido": True}},
            {"tipo": "orden", "datos": {"cumplido": True}},
        ],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    assert resultado["scores_por_categoria"]["rutina"] == 6  # 3 + 3


def test_score_intelectual_parcial():
    entries_por_cat = {
        "intelectual": [
            {"tipo": "programar", "datos": {"horas": 2}},
        ],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    # 2/4 horas = 50% de 25 = 12.5 → round = 12
    assert resultado["scores_por_categoria"]["intelectual"] == 12


def test_score_intelectual_mixto():
    entries_por_cat = {
        "intelectual": [
            {"tipo": "maestria", "datos": {"horas": 1}},
            {"tipo": "leer", "datos": {"minutos": 45}},
            {"tipo": "aprender", "datos": {"minutos": 30}},
        ],
    }
    resultado = calcular_score_diario(entries_por_cat, CONFIG)
    # 1h + 45min + 30min = 2.25h / 4h = 56.25% de 25 = 14.06 → round = 14
    assert resultado["scores_por_categoria"]["intelectual"] == 14


def test_categorias_suman_100():
    total = sum(DEFAULT_PESOS.values())
    assert total == 100
