from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Config

router = APIRouter(prefix="/api/config", tags=["config"])

DEFAULTS = {
    "meta_hora_madrugar": "07:00",
    "meta_horas_intelectual": "4",
    "meta_km_semanal": "20",
    "peso_gym_running": "20",
    "peso_comer_bien": "20",
    "peso_madrugar": "20",
    "peso_rutina": "15",
    "peso_intelectual": "25",
}


def seed_defaults(db: Session):
    for key, value in DEFAULTS.items():
        existing = db.query(Config).filter(Config.key == key).first()
        if not existing:
            db.add(Config(key=key, value=value))
    db.commit()


class ConfigUpdate(BaseModel):
    key: str
    value: str


@router.get("")
def get_config(db: Session = Depends(get_db)):
    rows = db.query(Config).all()
    config = {**DEFAULTS}
    for row in rows:
        config[row.key] = row.value
    return config


@router.put("")
def update_config(updates: list[ConfigUpdate], db: Session = Depends(get_db)):
    for u in updates:
        row = db.query(Config).filter(Config.key == u.key).first()
        if row:
            row.value = u.value
        else:
            db.add(Config(key=u.key, value=u.value))
    db.commit()
    return get_config(db=db)
