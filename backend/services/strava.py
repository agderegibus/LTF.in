import os
import time
import httpx
from dotenv import load_dotenv

load_dotenv()

STRAVA_CLIENT_ID = os.getenv("STRAVA_CLIENT_ID", "")
STRAVA_CLIENT_SECRET = os.getenv("STRAVA_CLIENT_SECRET", "")
STRAVA_API = "https://www.strava.com/api/v3"
STRAVA_OAUTH = "https://www.strava.com/oauth"


def get_authorize_url(redirect_uri: str) -> str:
    return (
        f"{STRAVA_OAUTH}/authorize"
        f"?client_id={STRAVA_CLIENT_ID}"
        f"&response_type=code"
        f"&redirect_uri={redirect_uri}"
        f"&scope=read,activity:read_all"
        f"&approval_prompt=auto"
    )


def exchange_code(code: str) -> dict:
    resp = httpx.post(f"{STRAVA_OAUTH}/token", data={
        "client_id": STRAVA_CLIENT_ID,
        "client_secret": STRAVA_CLIENT_SECRET,
        "code": code,
        "grant_type": "authorization_code",
    })
    resp.raise_for_status()
    return resp.json()


def refresh_access_token(refresh_token: str) -> dict:
    resp = httpx.post(f"{STRAVA_OAUTH}/token", data={
        "client_id": STRAVA_CLIENT_ID,
        "client_secret": STRAVA_CLIENT_SECRET,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    })
    resp.raise_for_status()
    return resp.json()


def get_activities(access_token: str, after_timestamp: int | None = None, per_page: int = 30) -> list[dict]:
    params = {"per_page": per_page}
    if after_timestamp:
        params["after"] = after_timestamp
    resp = httpx.get(
        f"{STRAVA_API}/athlete/activities",
        headers={"Authorization": f"Bearer {access_token}"},
        params=params,
    )
    resp.raise_for_status()
    return resp.json()


def activity_to_entry(activity: dict) -> dict | None:
    tipo_map = {
        "Run": "running",
        "Ride": "cycling",
        "WeightTraining": "gym",
        "Workout": "gym",
    }
    sport_type = activity.get("sport_type", activity.get("type", ""))
    tipo = tipo_map.get(sport_type, "otro")

    datos = {
        "strava_id": activity["id"],
        "nombre": activity.get("name", ""),
        "duracion_min": round(activity.get("moving_time", 0) / 60),
    }

    if tipo == "running":
        km = round(activity.get("distance", 0) / 1000, 2)
        tiempo_min = round(activity.get("moving_time", 0) / 60)
        datos["km"] = km
        datos["tiempo_min"] = tiempo_min
        if km > 0:
            pace_sec = (activity.get("moving_time", 0)) / km
            datos["pace"] = f"{int(pace_sec // 60)}:{int(pace_sec % 60):02d}/km"
    elif tipo == "cycling":
        datos["km"] = round(activity.get("distance", 0) / 1000, 2)

    return {
        "categoria": "gym_running",
        "tipo": tipo,
        "datos": datos,
        "texto_original": f"Strava: {activity.get('name', '')}",
        "fuente": "strava",
    }
