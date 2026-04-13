from datetime import date, timedelta
from backend.timezone import today_arg
from calendar import monthrange
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import extract
from backend.database import get_db
from backend.models import Entry

router = APIRouter(prefix="/api/finanzas", tags=["finanzas"])


@router.get("/balance")
def balance_mensual(
    month: str = Query(None, description="YYYY-MM format, default current month"),
    db: Session = Depends(get_db),
):
    """Monthly balance: income - fixed - variable expenses."""
    if month:
        year, mes = map(int, month.split("-"))
    else:
        hoy = today_arg()
        year, mes = hoy.year, hoy.month

    _, last_day = monthrange(year, mes)
    desde = date(year, mes, 1)
    hasta = date(year, mes, last_day)

    entries = (
        db.query(Entry)
        .filter(Entry.categoria == "finanzas", Entry.fecha >= desde, Entry.fecha <= hasta)
        .order_by(Entry.fecha, Entry.timestamp)
        .all()
    )

    ingresos = []
    gastos_fijos = []
    gastos_variables = []

    for e in entries:
        item = {
            "id": e.id,
            "fecha": e.fecha.isoformat(),
            "monto": e.datos.get("monto", 0) if isinstance(e.datos, dict) else 0,
            "concepto": e.datos.get("concepto", "") if isinstance(e.datos, dict) else "",
        }
        tipo = e.datos.get("tipo_finanza", e.tipo) if isinstance(e.datos, dict) else e.tipo
        if tipo in ("ingreso", "income"):
            ingresos.append(item)
        elif tipo in ("gasto_fijo", "fixed"):
            gastos_fijos.append(item)
        else:
            gastos_variables.append(item)

    total_ingresos = sum(i["monto"] for i in ingresos)
    total_fijos = sum(g["monto"] for g in gastos_fijos)
    total_variables = sum(g["monto"] for g in gastos_variables)

    return {
        "month": f"{year}-{mes:02d}",
        "ingresos": ingresos,
        "gastos_fijos": gastos_fijos,
        "gastos_variables": gastos_variables,
        "totales": {
            "ingresos": total_ingresos,
            "gastos_fijos": total_fijos,
            "gastos_variables": total_variables,
            "balance": total_ingresos - total_fijos - total_variables,
        },
    }
