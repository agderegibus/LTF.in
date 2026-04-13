from datetime import date, timedelta
from backend.timezone import today_arg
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
        "peso_gym_running": "25",
        "peso_comer_bien": "20",
        "peso_madrugar": "15",
        "peso_rutina": "10",
        "peso_intelectual": "30",
        "x_mode_enabled": "false",
        "peso_x_mode": "0",
    }
    rows = db.query(Config).all()
    for row in rows:
        defaults[row.key] = row.value
    result = {
        "meta_hora_madrugar": defaults["meta_hora_madrugar"],
        "meta_horas_intelectual": float(defaults["meta_horas_intelectual"]),
        "x_mode_enabled": defaults["x_mode_enabled"],
        "peso_x_mode": float(defaults["peso_x_mode"]),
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
def stats_today(fecha: str | None = None, db: Session = Depends(get_db)):
    hoy = date.fromisoformat(fecha) if fecha else today_arg()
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
    hoy = today_arg()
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


@router.get("/dashboard")
def stats_dashboard(db: Session = Depends(get_db)):
    """Comprehensive stats for the gamified dashboard."""
    hoy = today_arg()
    config = _get_config(db)

    # Last 30 days scores
    scores_30d = {}
    for i in range(30):
        dia = hoy - timedelta(days=i)
        entries = db.query(Entry).filter(Entry.fecha == dia).all()
        if entries:
            entries_dict = _entries_a_dict(entries)
            score = calcular_score_diario(entries_dict, config)
            scores_30d[dia.isoformat()] = score["score_total"]

    scores_list = list(scores_30d.values())

    # Current streak (consecutive days with score >= 70)
    current_streak = 0
    for i in range(1, 365):
        dia = hoy - timedelta(days=i)
        key = dia.isoformat()
        if key in scores_30d:
            if scores_30d[key] >= 70:
                current_streak += 1
            else:
                break
        else:
            # Check DB for older days
            entries = db.query(Entry).filter(Entry.fecha == dia).all()
            if not entries:
                break
            entries_dict = _entries_a_dict(entries)
            score = calcular_score_diario(entries_dict, config)
            if score["score_total"] >= 70:
                current_streak += 1
            else:
                break
    # Include today if score >= 70
    today_entries = db.query(Entry).filter(Entry.fecha == hoy).all()
    if today_entries:
        today_dict = _entries_a_dict(today_entries)
        today_score = calcular_score_diario(today_dict, config)
        if today_score["score_total"] >= 70:
            current_streak += 1

    # This week (Mon-Sun)
    lunes = hoy - timedelta(days=hoy.weekday())
    week_scores = []
    for i in range(7):
        dia = lunes + timedelta(days=i)
        if dia > hoy:
            break
        key = dia.isoformat()
        if key in scores_30d:
            week_scores.append(scores_30d[key])
        else:
            entries = db.query(Entry).filter(Entry.fecha == dia).all()
            entries_dict = _entries_a_dict(entries)
            score = calcular_score_diario(entries_dict, config)
            week_scores.append(score["score_total"])

    # This month
    primer_dia_mes = date(hoy.year, hoy.month, 1)
    month_scores = []
    dia = primer_dia_mes
    while dia <= hoy:
        key = dia.isoformat()
        if key in scores_30d:
            month_scores.append(scores_30d[key])
        else:
            entries = db.query(Entry).filter(Entry.fecha == dia).all()
            entries_dict = _entries_a_dict(entries)
            score = calcular_score_diario(entries_dict, config)
            month_scores.append(score["score_total"])
        dia += timedelta(days=1)

    # Personal records
    all_scores = scores_list if scores_list else [0]
    best_day = max(all_scores) if all_scores else 0
    perfect_days = sum(1 for s in all_scores if s >= 100)
    days_above_70 = sum(1 for s in all_scores if s >= 70)

    # Last 7 days trend
    last_7 = []
    for i in range(7):
        dia = hoy - timedelta(days=i)
        key = dia.isoformat()
        last_7.append(scores_30d.get(key, 0))
    last_7.reverse()

    # Previous 7 days for comparison
    prev_7 = []
    for i in range(7, 14):
        dia = hoy - timedelta(days=i)
        key = dia.isoformat()
        prev_7.append(scores_30d.get(key, 0))

    avg_last_7 = round(sum(last_7) / len(last_7)) if last_7 else 0
    avg_prev_7 = round(sum(prev_7) / len(prev_7)) if prev_7 else 0

    return {
        "current_streak": current_streak,
        "best_day_score": best_day,
        "perfect_days_30d": perfect_days,
        "days_above_70_30d": days_above_70,
        "total_logged_days_30d": len(scores_list),
        "week": {
            "scores": week_scores,
            "avg": round(sum(week_scores) / len(week_scores)) if week_scores else 0,
            "days_logged": len(week_scores),
        },
        "month": {
            "scores": month_scores,
            "avg": round(sum(month_scores) / len(month_scores)) if month_scores else 0,
            "days_logged": len(month_scores),
            "days_in_month": (date(hoy.year, hoy.month + 1, 1) - timedelta(days=1)).day if hoy.month < 12 else 31,
        },
        "last_7_days": last_7,
        "trend_7d": avg_last_7 - avg_prev_7,  # positive = improving
        "last_30_scores": scores_30d,
        "consistency_30d": round((days_above_70 / len(all_scores)) * 100) if all_scores else 0,
    }
