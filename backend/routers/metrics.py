from datetime import date, timedelta
from backend.timezone import today_arg
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Entry

router = APIRouter(prefix="/api/metrics", tags=["metrics"])


class MetricIn(BaseModel):
    tipo: str  # "peso", "grasa", etc.
    valor: float
    fecha: str | None = None  # YYYY-MM-DD, default today


@router.post("")
def log_metric(payload: MetricIn, db: Session = Depends(get_db)):
    """Log a body metric (weight, body fat, etc.)."""
    fecha = date.fromisoformat(payload.fecha) if payload.fecha else today_arg()
    entry = Entry(
        fecha=fecha,
        categoria="metricas",
        tipo=payload.tipo,
        datos={"valor": payload.valor, "unidad": _get_unit(payload.tipo)},
        fuente="manual",
    )
    db.add(entry)
    db.commit()
    return {"id": entry.id, "tipo": payload.tipo, "valor": payload.valor, "fecha": fecha.isoformat()}


@router.get("/history")
def metric_history(
    tipo: str = Query("peso", description="Metric type: peso, grasa, etc."),
    days: int = Query(90, description="Number of days to look back"),
    db: Session = Depends(get_db),
):
    """Get metric history for charting."""
    desde = today_arg() - timedelta(days=days)
    entries = (
        db.query(Entry)
        .filter(
            Entry.categoria == "metricas",
            Entry.tipo == tipo,
            Entry.fecha >= desde,
        )
        .order_by(Entry.fecha)
        .all()
    )

    data = []
    for e in entries:
        valor = e.datos.get("valor", 0) if isinstance(e.datos, dict) else 0
        data.append({
            "id": e.id,
            "fecha": e.fecha.isoformat(),
            "valor": valor,
        })

    return {
        "tipo": tipo,
        "unidad": _get_unit(tipo),
        "data": data,
    }


def _get_unit(tipo: str) -> str:
    units = {"peso": "kg", "grasa": "%", "musculo": "%", "agua": "%"}
    return units.get(tipo, "")
