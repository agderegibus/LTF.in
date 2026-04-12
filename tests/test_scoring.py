from datetime import date
from backend.services.scoring import calcular_score_diario, CATEGORIAS


def test_score_dia_perfecto():
    entries_por_cat = {
        "gym_running": [{"tipo": "running", "datos": {"km": 5}}],
        "comer_bien": [
            {"tipo": "comida", "datos": {"sana": True}},
            {"tipo": "comida", "datos": {"sana": True}},
            {"tipo": "comida", "datos": {"sana": True}},
        ],
        "madrugar": [{"tipo": "hora", "datos": {"hora": "06:30"}}],
        "rutina": [
            {"tipo": "no_bedrotting", "datos": {"cumplido": True}},
            {"tipo": "hacer_cama", "datos": {"cumplido": True}},
        ],
        "maestria": [{"tipo": "estudio", "datos": {"horas": 3}}],
        "programar": [{"tipo": "codigo", "datos": {"horas": 3}}],
        "aprender": [{"tipo": "sesion", "datos": {"minutos": 45}}],
        "finanzas": [{"tipo": "gasto", "datos": {"monto": 10000}}],
    }
    config = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": 2,
        "meta_horas_programar": 2,
        "presupuesto_diario": 20000,
    }
    resultado = calcular_score_diario(entries_por_cat, config)
    assert resultado["score_total"] == 100


def test_score_dia_vacio():
    resultado = calcular_score_diario({}, {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": 2,
        "meta_horas_programar": 2,
        "presupuesto_diario": 20000,
    })
    assert resultado["score_total"] == 0


def test_score_madrugar_tarde():
    entries_por_cat = {
        "madrugar": [{"tipo": "hora", "datos": {"hora": "08:00"}}],
    }
    config = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": 2,
        "meta_horas_programar": 2,
        "presupuesto_diario": 20000,
    }
    resultado = calcular_score_diario(entries_por_cat, config)
    # 60 min tarde / 8 min por punto = 7.5 puntos perdidos → 15 - 7.5 = 7.5 → round = 8
    assert resultado["scores_por_categoria"]["madrugar"] == 8


def test_score_rutina_parcial():
    entries_por_cat = {
        "rutina": [
            {"tipo": "no_bedrotting", "datos": {"cumplido": True}},
        ],
    }
    config = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": 2,
        "meta_horas_programar": 2,
        "presupuesto_diario": 20000,
    }
    resultado = calcular_score_diario(entries_por_cat, config)
    assert resultado["scores_por_categoria"]["rutina"] == 5


def test_score_finanzas_sobre_presupuesto():
    entries_por_cat = {
        "finanzas": [
            {"tipo": "gasto", "datos": {"monto": 15000}},
            {"tipo": "gasto", "datos": {"monto": 10000}},
        ],
    }
    config = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": 2,
        "meta_horas_programar": 2,
        "presupuesto_diario": 20000,
    }
    resultado = calcular_score_diario(entries_por_cat, config)
    assert resultado["scores_por_categoria"]["finanzas"] == 0
