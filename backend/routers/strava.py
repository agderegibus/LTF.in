import os
import time
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from dotenv import load_dotenv
from backend.database import get_db
from backend.models import Entry, StravaToken
from backend.services import strava as strava_service

load_dotenv()

router = APIRouter(prefix="/api/strava", tags=["strava"])


def _get_tokens(db: Session) -> dict:
    token_row = db.query(StravaToken).filter(StravaToken.id == 1).first()
    if token_row and token_row.access_token:
        return {
            "access_token": token_row.access_token,
            "refresh_token": token_row.refresh_token,
            "expires_at": token_row.expires_at,
        }
    return {
        "access_token": os.getenv("STRAVA_ACCESS_TOKEN", ""),
        "refresh_token": os.getenv("STRAVA_REFRESH_TOKEN", ""),
        "expires_at": 0,
    }


def _save_tokens(db: Session, data: dict):
    token_row = db.query(StravaToken).filter(StravaToken.id == 1).first()
    if not token_row:
        token_row = StravaToken(id=1)
        db.add(token_row)
    token_row.access_token = data.get("access_token", token_row.access_token)
    token_row.refresh_token = data.get("refresh_token", token_row.refresh_token)
    token_row.expires_at = data.get("expires_at", token_row.expires_at)
    if "athlete" in data:
        token_row.athlete_id = data["athlete"]["id"]
    db.commit()


def _ensure_valid_token(db: Session) -> str:
    tokens = _get_tokens(db)
    if tokens["expires_at"] < time.time() and tokens["refresh_token"]:
        new_tokens = strava_service.refresh_access_token(tokens["refresh_token"])
        _save_tokens(db, new_tokens)
        return new_tokens["access_token"]
    return tokens["access_token"]


@router.get("/connect")
def connect(request: Request):
    redirect_uri = f"{request.base_url}api/strava/callback"
    url = strava_service.get_authorize_url(redirect_uri)
    return RedirectResponse(url=url)


@router.get("/callback")
def callback(code: str, db: Session = Depends(get_db)):
    data = strava_service.exchange_code(code)
    _save_tokens(db, data)
    return RedirectResponse(url="/")


@router.post("/sync")
def sync(db: Session = Depends(get_db)):
    try:
        access_token = _ensure_valid_token(db)
    except Exception as e:
        return {"error": f"No se pudo obtener token: {str(e)}", "actividades": 0}

    from backend.timezone import now_arg
    after = int((now_arg() - timedelta(hours=48)).timestamp())

    try:
        activities = strava_service.get_activities(access_token, after_timestamp=after)
    except Exception as e:
        return {"error": f"Error al obtener actividades: {str(e)}", "actividades": 0}

    nuevas = 0
    for act in activities:
        entry_data = strava_service.activity_to_entry(act)
        if not entry_data:
            continue

        strava_id = entry_data["datos"].get("strava_id")
        fecha_act = datetime.fromisoformat(act["start_date_local"].replace("Z", "+00:00")).date()

        existente = db.query(Entry).filter(
            Entry.fuente == "strava",
            Entry.fecha == fecha_act,
        ).all()
        ids_existentes = [e.datos.get("strava_id") for e in existente if isinstance(e.datos, dict)]
        if strava_id in ids_existentes:
            continue

        km_strava = entry_data["datos"].get("km", 0)
        if km_strava > 0:
            manuales = db.query(Entry).filter(
                Entry.fecha == fecha_act,
                Entry.categoria == "gym_running",
                Entry.fuente != "strava",
            ).all()
            duplicado = False
            for m in manuales:
                km_manual = m.datos.get("km", 0) if isinstance(m.datos, dict) else 0
                if km_manual > 0 and abs(km_manual - km_strava) / km_strava < 0.2:
                    m.datos = entry_data["datos"]
                    m.fuente = "strava"
                    m.texto_original = entry_data["texto_original"]
                    duplicado = True
                    break
            if duplicado:
                db.commit()
                continue

        entry = Entry(
            fecha=fecha_act,
            categoria=entry_data["categoria"],
            tipo=entry_data["tipo"],
            datos=entry_data["datos"],
            texto_original=entry_data["texto_original"],
            fuente="strava",
        )
        db.add(entry)
        nuevas += 1

    db.commit()
    return {"actividades": nuevas, "total_revisadas": len(activities)}
