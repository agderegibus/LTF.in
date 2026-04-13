from datetime import date, datetime
from backend.timezone import today_arg
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Entry

router = APIRouter(prefix="/api/entries", tags=["entries"])


class EntryIn(BaseModel):
    categoria: str
    tipo: str = ""
    datos: dict = {}
    texto_original: str | None = None
    fuente: str = "manual"


class BulkEntriesIn(BaseModel):
    entries: list[EntryIn]
    fecha: str | None = None  # YYYY-MM-DD, default hoy


class EntryOut(BaseModel):
    id: int
    timestamp: datetime
    fecha: date
    categoria: str
    tipo: str
    datos: dict
    texto_original: str | None
    fuente: str

    class Config:
        from_attributes = True


@router.post("/bulk")
def crear_entries_bulk(payload: BulkEntriesIn, db: Session = Depends(get_db)):
    fecha_target = date.fromisoformat(payload.fecha) if payload.fecha else today_arg()
    # Categories that only allow one entry per day (replace if exists)
    UNICAS_POR_DIA = {"madrugar", "x_mode"}

    creadas = []
    for e in payload.entries:
        # If unique-per-day category, replace existing
        if e.categoria in UNICAS_POR_DIA:
            existente = db.query(Entry).filter(
                Entry.fecha == fecha_target,
                Entry.categoria == e.categoria,
            ).first()
            if existente:
                existente.tipo = e.tipo
                existente.datos = e.datos
                existente.texto_original = e.texto_original
                existente.fuente = e.fuente
                db.flush()
                creadas.append(existente)
                continue

        entry = Entry(
            fecha=fecha_target,
            categoria=e.categoria,
            tipo=e.tipo,
            datos=e.datos,
            texto_original=e.texto_original,
            fuente=e.fuente,
        )
        db.add(entry)
        db.flush()
        creadas.append(entry)
    db.commit()
    return {
        "cantidad": len(creadas),
        "entries": [EntryOut.model_validate(e) for e in creadas],
    }


@router.get("")
def listar_entries(fecha: str | None = None, db: Session = Depends(get_db)):
    fecha_target = date.fromisoformat(fecha) if fecha else today_arg()
    entries = db.query(Entry).filter(Entry.fecha == fecha_target).order_by(Entry.timestamp).all()
    return [EntryOut.model_validate(e) for e in entries]


@router.delete("/last")
def borrar_ultimo_entry(db: Session = Depends(get_db)):
    entry = db.query(Entry).order_by(Entry.timestamp.desc()).first()
    if not entry:
        raise HTTPException(status_code=404, detail="No hay entries")
    db.delete(entry)
    db.commit()
    return {"deleted": EntryOut.model_validate(entry)}


@router.delete("/{entry_id}")
def borrar_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(Entry).filter(Entry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry no encontrada")
    db.delete(entry)
    db.commit()
    return {"deleted": EntryOut.model_validate(entry)}
