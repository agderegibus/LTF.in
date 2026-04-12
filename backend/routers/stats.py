from datetime import date, timedelta
from collections import defaultdict
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Entry, Streak, Config
from backend.services.scoring import calcular_score_diario

router = APIRouter(prefix="/api/stats", tags=["stats"])


def _get_config(db: Session) -> dict:
    defaults = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_intelectual": "4",
        "meta_km_semanal": "20",
        "peso_gym_running": "20",
        "peso_comer_bien": "20",
        "peso_madrugar": "20",
        "peso_rutina": "15",
        "peso_intelectual": "25",
    }
    rows = db.query(Config).all()
    for row in rows:
        defaults[row.key] = row.value
    result = {
        "meta_hora_madrugar": defaults["meta_hora_madrugar"],
        "meta_horas_intelectual": float(defaults["meta_horas_intelectual"]),
        "meta_km_semanal": float(defaults["meta_km_semanal"]),
    }
    # Add weights as floats
    for cat in ["gym_running", "comer_bien", "madrugar", "rutina", "intelectual"]:
        result[f"peso_{cat}"] = float(defaults[f"peso_{cat}"])
    return result


def _entries_a_dict(entries: list[Entry]) -> dict[str, list[dict]]:
    por_cat: dict[str, list[dict]] = defaultdict(list)
    for e in entries:
        por_cat[e.categoria].append({"tipo": e.tipo, "datos": e.datos})
    return dict(por_cat)


def _get_streaks(db: Session) -> dict[str, dict]:
    streaks = db.query(Streak).all()
    return {s.categoria: {"actual": s.streak_actual, "max": s.streak_max} for s in streaks}


@router.get("/today")
def stats_today(db: Session = Depends(get_db)):
    hoy = date.today()
    entries = db.query(Entry).filter(Entry.fecha == hoy).all()
    entries_dict = _entries_a_dict(entries)
    config = _get_config(db)
    score = calcular_score_diario(entries_dict, config)
    streaks = _get_streaks(db)

    entries_hoy = []
    for e in entries:
        entries_hoy.append({
            "id": e.id,
            "categoria": e.categoria,
            "tipo": e.tipo,
            "datos": e.datos,
            "texto_original": e.texto_original,
            "fuente": e.fuente,
            "timestamp": e.timestamp.isoformat() if e.timestamp else None,
        })

    return {
        **score,
        "fecha": hoy.isoformat(),
        "streaks": streaks,
        "entries_hoy": entries_hoy,
        "config": config,
    }


@router.get("/week")
def stats_week(db: Session = Depends(get_db)):
    hoy = date.today()
    lunes = hoy - timedelta(days=hoy.weekday())
    dias = []
    total = 0
    count = 0

    for i in range(7):
        dia = lunes + timedelta(days=i)
        entries = db.query(Entry).filter(Entry.fecha == dia).all()
        entries_dict = _entries_a_dict(entries)
        config = _get_config(db)
        score = calcular_score_diario(entries_dict, config)
        dia_data = {
            "fecha": dia.isoformat(),
            "dia_semana": ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"][i],
            "score": score["score_total"],
            "completado": dia <= hoy,
        }
        dias.append(dia_data)
        if dia <= hoy:
            total += score["score_total"]
            count += 1

    promedio = round(total / count) if count > 0 else 0
    if promedio >= 95:
        nivel = "S"
    elif promedio >= 85:
        nivel = "A"
    elif promedio >= 70:
        nivel = "B"
    elif promedio >= 50:
        nivel = "C"
    else:
        nivel = "D"

    return {"dias": dias, "promedio": promedio, "nivel": nivel}


@router.get("/range")
def stats_range(
    from_date: str = Query(..., alias="from"),
    to_date: str = Query(..., alias="to"),
    db: Session = Depends(get_db),
):
    """Returns {date: score} for a range of dates."""
    start = date.fromisoformat(from_date)
    end = date.fromisoformat(to_date)
    result = {}
    current = start
    config = _get_config(db)
    while current <= end:
        entries = db.query(Entry).filter(Entry.fecha == current).all()
        entries_dict = _entries_a_dict(entries)
        score = calcular_score_diario(entries_dict, config)
        result[current.isoformat()] = score["score_total"]
        current += timedelta(days=1)
    return result


@router.get("/achievements")
def stats_achievements(db: Session = Depends(get_db)):
    streaks = db.query(Streak).all()
    logros = []

    streak_general = max((s.streak_actual for s in streaks), default=0)
    streak_max = max((s.streak_max for s in streaks), default=0)

    if streak_max >= 7:
        logros.append({"nombre": "Primera semana", "descripcion": "7 días seguidos", "desbloqueado": True})
    if streak_max >= 30:
        logros.append({"nombre": "Racha de fuego", "descripcion": "30 días con score ≥ 70", "desbloqueado": True})

    if streak_max < 7:
        logros.append({"nombre": "Primera semana", "descripcion": "7 días seguidos", "desbloqueado": False, "progreso": f"{streak_general}/7"})
    if streak_max < 30:
        logros.append({"nombre": "Racha de fuego", "descripcion": "30 días con score ≥ 70", "desbloqueado": False, "progreso": f"{streak_general}/30"})

    return logros
