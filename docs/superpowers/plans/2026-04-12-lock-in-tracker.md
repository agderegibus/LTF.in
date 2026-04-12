# Lock In — Life Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a life tracker app with a dark minimal + fire accents dashboard, FastAPI backend with SQLite, Strava integration, and a Claude Code `/track` skill for natural language input.

**Architecture:** FastAPI serves both the REST API and the React frontend (built as static files). SQLite stores all data in `data/lockin.db`. The `/track` Claude Code skill parses natural language and POSTs structured entries to the API. Strava syncs via OAuth2.

**Tech Stack:** Python 3.11+, FastAPI, SQLAlchemy, SQLite, React 18, Vite, TypeScript

---

## File Structure

```
tracker/
├── backend/
│   ├── __init__.py
│   ├── main.py              → FastAPI app, CORS, mount static, include routers
│   ├── database.py          → SQLAlchemy engine, session, Base
│   ├── models.py            → Entry, DailyScore, Streak, StravaToken, Config
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── entries.py       → POST /api/entries/bulk, GET /api/entries, DELETE /api/entries/{id}, DELETE /api/entries/last
│   │   ├── stats.py         → GET /api/stats/today, /api/stats/week, /api/stats/achievements
│   │   └── strava.py        → GET /api/strava/connect, /api/strava/callback, POST /api/strava/sync
│   └── services/
│       ├── __init__.py
│       ├── scoring.py       → calcular_score_diario(), calcular_streaks(), obtener_logros()
│       └── strava.py        → StravaClient: refresh_token(), get_activities(), sync()
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx           → Single page: TopBar + ScoreBanner + QuickInput + CardsGrid + WeekHeatmap
│       ├── api.ts            → fetch wrapper: getStatsToday, getStatsWeek, postEntries, etc.
│       ├── types.ts          → TypeScript interfaces matching API responses
│       ├── theme.css         → Global dark theme + fire accents + responsive grid
│       └── components/
│           ├── TopBar.tsx
│           ├── ScoreBanner.tsx
│           ├── QuickInput.tsx
│           ├── CategoryCard.tsx
│           └── WeekHeatmap.tsx
├── tests/
│   ├── __init__.py
│   ├── conftest.py          → TestClient fixture, test DB setup
│   ├── test_entries.py
│   ├── test_scoring.py
│   ├── test_stats.py
│   └── test_strava.py
├── data/                    → Created at runtime, holds lockin.db
├── .env                     → STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_ACCESS_TOKEN, STRAVA_REFRESH_TOKEN
├── .gitignore
├── requirements.txt
├── start.bat
└── docs/
```

---

### Task 1: Backend Foundation — Database & Models

**Files:**
- Create: `backend/__init__.py`
- Create: `backend/database.py`
- Create: `backend/models.py`
- Create: `backend/main.py`
- Create: `requirements.txt`
- Create: `tests/__init__.py`
- Create: `tests/conftest.py`
- Create: `tests/test_entries.py`

- [ ] **Step 1: Create requirements.txt**

```
fastapi==0.115.0
uvicorn[standard]==0.30.0
sqlalchemy==2.0.35
pydantic==2.9.0
python-dotenv==1.0.1
httpx==0.27.0
pytest==8.3.0
pytest-asyncio==0.24.0
```

- [ ] **Step 2: Create backend/__init__.py**

Empty file.

- [ ] **Step 3: Create backend/database.py**

```python
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")
os.makedirs(DATA_DIR, exist_ok=True)

DATABASE_URL = f"sqlite:///{os.path.join(DATA_DIR, 'lockin.db')}"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

- [ ] **Step 4: Create backend/models.py**

```python
from datetime import date, datetime
from sqlalchemy import Integer, String, Text, Date, DateTime, JSON, Float
from sqlalchemy.orm import Mapped, mapped_column
from backend.database import Base


class Entry(Base):
    __tablename__ = "entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    fecha: Mapped[date] = mapped_column(Date)
    categoria: Mapped[str] = mapped_column(String(50))
    tipo: Mapped[str] = mapped_column(String(50))
    datos: Mapped[dict] = mapped_column(JSON, default=dict)
    texto_original: Mapped[str | None] = mapped_column(Text, nullable=True)
    fuente: Mapped[str] = mapped_column(String(20), default="manual")


class DailyScore(Base):
    __tablename__ = "daily_scores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    fecha: Mapped[date] = mapped_column(Date, unique=True)
    scores_por_categoria: Mapped[dict] = mapped_column(JSON, default=dict)
    score_total: Mapped[int] = mapped_column(Integer, default=0)
    streak_general: Mapped[int] = mapped_column(Integer, default=0)


class Streak(Base):
    __tablename__ = "streaks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    categoria: Mapped[str] = mapped_column(String(50), unique=True)
    streak_actual: Mapped[int] = mapped_column(Integer, default=0)
    streak_max: Mapped[int] = mapped_column(Integer, default=0)
    ultima_fecha: Mapped[date | None] = mapped_column(Date, nullable=True)


class StravaToken(Base):
    __tablename__ = "strava_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    access_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    refresh_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    expires_at: Mapped[int] = mapped_column(Integer, default=0)
    athlete_id: Mapped[int | None] = mapped_column(Integer, nullable=True)


class Config(Base):
    __tablename__ = "config"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[str] = mapped_column(Text)
```

- [ ] **Step 5: Create backend/main.py (minimal)**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine, Base

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Lock In")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}
```

- [ ] **Step 6: Create tests/conftest.py**

```python
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient
from backend.database import Base, get_db
from backend.main import app

TEST_DATABASE_URL = "sqlite:///./test_lockin.db"
test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db():
    session = TestSession()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
```

- [ ] **Step 7: Write test for health endpoint**

Create `tests/test_entries.py`:

```python
def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

- [ ] **Step 8: Run tests**

Run: `cd /mnt/c/Users/aggonzalez/Desktop/tracker && python -m pytest tests/test_entries.py -v`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add backend/ tests/ requirements.txt
git commit -m "feat: backend foundation — models, database, FastAPI app"
```

---

### Task 2: Entries Router — Bulk Create, List, Delete

**Files:**
- Create: `backend/routers/__init__.py`
- Create: `backend/routers/entries.py`
- Modify: `backend/main.py` (add router)
- Modify: `tests/test_entries.py` (add entry tests)

- [ ] **Step 1: Write failing tests for entries**

Add to `tests/test_entries.py`:

```python
from datetime import date


def test_crear_entries_bulk(client):
    response = client.post("/api/entries/bulk", json={
        "entries": [
            {
                "categoria": "gym_running",
                "tipo": "running",
                "datos": {"km": 5, "tiempo_min": 28},
                "texto_original": "corrí 5km en 28 min",
                "fuente": "skill"
            },
            {
                "categoria": "madrugar",
                "tipo": "hora",
                "datos": {"hora": "07:15"},
                "texto_original": "me levanté 7:15",
                "fuente": "skill"
            }
        ]
    })
    assert response.status_code == 200
    data = response.json()
    assert data["cantidad"] == 2
    assert len(data["entries"]) == 2
    assert data["entries"][0]["categoria"] == "gym_running"


def test_listar_entries_por_fecha(client):
    hoy = date.today().isoformat()
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "finanzas", "tipo": "gasto", "datos": {"monto": 5000, "concepto": "almuerzo"}, "fuente": "manual"}
        ]
    })
    response = client.get(f"/api/entries?fecha={hoy}")
    assert response.status_code == 200
    entries = response.json()
    assert len(entries) == 1
    assert entries[0]["categoria"] == "finanzas"


def test_borrar_entry(client):
    resp = client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "maestria", "tipo": "estudio", "datos": {"horas": 2}, "fuente": "skill"}
        ]
    })
    entry_id = resp.json()["entries"][0]["id"]
    delete_resp = client.delete(f"/api/entries/{entry_id}")
    assert delete_resp.status_code == 200

    hoy = date.today().isoformat()
    entries = client.get(f"/api/entries?fecha={hoy}").json()
    assert len(entries) == 0


def test_borrar_ultimo_entry(client):
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "gym_running", "tipo": "running", "datos": {"km": 3}, "fuente": "skill"},
            {"categoria": "finanzas", "tipo": "gasto", "datos": {"monto": 1000}, "fuente": "skill"}
        ]
    })
    resp = client.delete("/api/entries/last")
    assert resp.status_code == 200
    assert resp.json()["deleted"]["categoria"] == "finanzas"
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `python -m pytest tests/test_entries.py -v`
Expected: FAIL — 404 on `/api/entries/bulk`

- [ ] **Step 3: Create backend/routers/__init__.py**

Empty file.

- [ ] **Step 4: Create backend/routers/entries.py**

```python
from datetime import date, datetime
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
    fecha_target = date.fromisoformat(payload.fecha) if payload.fecha else date.today()
    creadas = []
    for e in payload.entries:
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
    fecha_target = date.fromisoformat(fecha) if fecha else date.today()
    entries = db.query(Entry).filter(Entry.fecha == fecha_target).order_by(Entry.timestamp).all()
    return [EntryOut.model_validate(e) for e in entries]


@router.delete("/{entry_id}")
def borrar_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.query(Entry).filter(Entry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Entry no encontrada")
    db.delete(entry)
    db.commit()
    return {"deleted": EntryOut.model_validate(entry)}


@router.delete("/last")
def borrar_ultimo_entry(db: Session = Depends(get_db)):
    entry = db.query(Entry).order_by(Entry.timestamp.desc()).first()
    if not entry:
        raise HTTPException(status_code=404, detail="No hay entries")
    db.delete(entry)
    db.commit()
    return {"deleted": EntryOut.model_validate(entry)}
```

- [ ] **Step 5: Register router in main.py**

Add to `backend/main.py` after the CORS middleware:

```python
from backend.routers import entries

app.include_router(entries.router)
```

- [ ] **Step 6: Run tests**

Run: `python -m pytest tests/test_entries.py -v`
Expected: ALL PASS

- [ ] **Step 7: Commit**

```bash
git add backend/routers/ tests/test_entries.py backend/main.py
git commit -m "feat: entries router — bulk create, list, delete"
```

---

### Task 3: Scoring Service

**Files:**
- Create: `backend/services/__init__.py`
- Create: `backend/services/scoring.py`
- Create: `tests/test_scoring.py`

- [ ] **Step 1: Write failing tests**

Create `tests/test_scoring.py`:

```python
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
        "no_bedrotting": [{"tipo": "check", "datos": {"cumplido": True}}],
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
    # 60 min tarde / 8 min por punto = 7.5 puntos perdidos → 15 - 7.5 = 7.5 → round = 8 (int)
    assert resultado["scores_por_categoria"]["madrugar"] == 8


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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `python -m pytest tests/test_scoring.py -v`
Expected: FAIL — cannot import `calcular_score_diario`

- [ ] **Step 3: Create backend/services/__init__.py**

Empty file.

- [ ] **Step 4: Create backend/services/scoring.py**

```python
from datetime import datetime

CATEGORIAS = {
    "gym_running": {"peso": 15},
    "comer_bien": {"peso": 15},
    "madrugar": {"peso": 15},
    "no_bedrotting": {"peso": 10},
    "maestria": {"peso": 15},
    "programar": {"peso": 15},
    "aprender": {"peso": 10},
    "finanzas": {"peso": 5},
}


def _score_gym(entries: list[dict]) -> int:
    return 15 if len(entries) > 0 else 0


def _score_comer(entries: list[dict]) -> int:
    if not entries:
        return 0
    total = len(entries)
    sanas = sum(1 for e in entries if e.get("datos", {}).get("sana", False))
    return round((sanas / total) * 15)


def _score_madrugar(entries: list[dict], meta: str) -> int:
    if not entries:
        return 0
    hora_str = entries[0].get("datos", {}).get("hora", meta)
    hora_real = datetime.strptime(hora_str, "%H:%M")
    hora_meta = datetime.strptime(meta, "%H:%M")
    diff_min = (hora_real - hora_meta).total_seconds() / 60
    if diff_min <= 0:
        return 15
    puntos_perdidos = diff_min / 8
    return max(0, round(15 - puntos_perdidos))


def _score_bedrotting(entries: list[dict]) -> int:
    if not entries:
        return 0
    return 10 if entries[0].get("datos", {}).get("cumplido", False) else 0


def _score_horas(entries: list[dict], meta_horas: float, peso: int) -> int:
    if not entries:
        return 0
    total_horas = sum(e.get("datos", {}).get("horas", 0) for e in entries)
    ratio = min(total_horas / meta_horas, 1.0) if meta_horas > 0 else 0
    return round(ratio * peso)


def _score_aprender(entries: list[dict]) -> int:
    if not entries:
        return 0
    total_min = sum(e.get("datos", {}).get("minutos", 0) for e in entries)
    # Si registró horas en vez de minutos
    total_min += sum(e.get("datos", {}).get("horas", 0) * 60 for e in entries)
    if total_min >= 30:
        return 10
    if total_min >= 15:
        return 5
    return 0


def _score_finanzas(entries: list[dict], presupuesto: float) -> int:
    if not entries:
        return 5  # No gastó = OK
    total_gasto = sum(e.get("datos", {}).get("monto", 0) for e in entries)
    return 5 if total_gasto <= presupuesto else 0


def calcular_score_diario(entries_por_cat: dict[str, list[dict]], config: dict) -> dict:
    scores = {}
    scores["gym_running"] = _score_gym(entries_por_cat.get("gym_running", []))
    scores["comer_bien"] = _score_comer(entries_por_cat.get("comer_bien", []))
    scores["madrugar"] = _score_madrugar(
        entries_por_cat.get("madrugar", []),
        config.get("meta_hora_madrugar", "07:00"),
    )
    scores["no_bedrotting"] = _score_bedrotting(entries_por_cat.get("no_bedrotting", []))
    scores["maestria"] = _score_horas(
        entries_por_cat.get("maestria", []),
        config.get("meta_horas_maestria", 2),
        15,
    )
    scores["programar"] = _score_horas(
        entries_por_cat.get("programar", []),
        config.get("meta_horas_programar", 2),
        15,
    )
    scores["aprender"] = _score_aprender(entries_por_cat.get("aprender", []))
    scores["finanzas"] = _score_finanzas(
        entries_por_cat.get("finanzas", []),
        config.get("presupuesto_diario", 20000),
    )

    return {
        "scores_por_categoria": scores,
        "score_total": sum(scores.values()),
    }
```

- [ ] **Step 5: Run tests**

Run: `python -m pytest tests/test_scoring.py -v`
Expected: ALL PASS

- [ ] **Step 6: Commit**

```bash
git add backend/services/ tests/test_scoring.py
git commit -m "feat: scoring service — daily score calculation"
```

---

### Task 4: Stats Router

**Files:**
- Create: `backend/routers/stats.py`
- Create: `tests/test_stats.py`
- Modify: `backend/main.py` (add router)

- [ ] **Step 1: Write failing tests**

Create `tests/test_stats.py`:

```python
from datetime import date


def test_stats_today_vacio(client):
    response = client.get("/api/stats/today")
    assert response.status_code == 200
    data = response.json()
    assert data["score_total"] == 5  # finanzas da 5 si no gastó
    assert "scores_por_categoria" in data
    assert "streaks" in data
    assert "entries_hoy" in data


def test_stats_today_con_entries(client):
    client.post("/api/entries/bulk", json={
        "entries": [
            {"categoria": "gym_running", "tipo": "running", "datos": {"km": 5}, "fuente": "skill"},
            {"categoria": "madrugar", "tipo": "hora", "datos": {"hora": "06:50"}, "fuente": "skill"},
        ]
    })
    response = client.get("/api/stats/today")
    data = response.json()
    assert data["scores_por_categoria"]["gym_running"] == 15
    assert data["scores_por_categoria"]["madrugar"] == 15
    assert data["score_total"] >= 35


def test_stats_week(client):
    response = client.get("/api/stats/week")
    assert response.status_code == 200
    data = response.json()
    assert "dias" in data
    assert "promedio" in data
    assert "nivel" in data


def test_stats_achievements_vacio(client):
    response = client.get("/api/stats/achievements")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `python -m pytest tests/test_stats.py -v`
Expected: FAIL — 404

- [ ] **Step 3: Create backend/routers/stats.py**

```python
from datetime import date, timedelta
from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Entry, Streak, Config
from backend.services.scoring import calcular_score_diario

router = APIRouter(prefix="/api/stats", tags=["stats"])


def _get_config(db: Session) -> dict:
    defaults = {
        "meta_hora_madrugar": "07:00",
        "meta_horas_maestria": "2",
        "meta_horas_programar": "2",
        "presupuesto_diario": "20000",
        "meta_km_semanal": "20",
    }
    rows = db.query(Config).all()
    for row in rows:
        defaults[row.key] = row.value
    return {
        "meta_hora_madrugar": defaults["meta_hora_madrugar"],
        "meta_horas_maestria": float(defaults["meta_horas_maestria"]),
        "meta_horas_programar": float(defaults["meta_horas_programar"]),
        "presupuesto_diario": float(defaults["presupuesto_diario"]),
        "meta_km_semanal": float(defaults["meta_km_semanal"]),
    }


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

    # Entries serializadas para el frontend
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
    # Lunes de esta semana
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

    # Logros pendientes como referencia
    if streak_max < 7:
        logros.append({"nombre": "Primera semana", "descripcion": "7 días seguidos", "desbloqueado": False, "progreso": f"{streak_general}/7"})
    if streak_max < 30:
        logros.append({"nombre": "Racha de fuego", "descripcion": "30 días con score ≥ 70", "desbloqueado": False, "progreso": f"{streak_general}/30"})

    return logros
```

- [ ] **Step 4: Register router in main.py**

Add to `backend/main.py`:

```python
from backend.routers import entries, stats

app.include_router(entries.router)
app.include_router(stats.router)
```

- [ ] **Step 5: Run tests**

Run: `python -m pytest tests/test_stats.py -v`
Expected: ALL PASS

- [ ] **Step 6: Commit**

```bash
git add backend/routers/stats.py tests/test_stats.py backend/main.py
git commit -m "feat: stats router — today, week, achievements"
```

---

### Task 5: Strava Integration

**Files:**
- Create: `backend/services/strava.py`
- Create: `backend/routers/strava.py`
- Create: `tests/test_strava.py`
- Modify: `backend/main.py` (add router)
- Create: `.env`

- [ ] **Step 1: Create .env file**

```
STRAVA_CLIENT_ID=223792
STRAVA_CLIENT_SECRET=55c915436baeed0a780da50e2dc054e4a5add76f
STRAVA_ACCESS_TOKEN=3e14a2a85800f245a026399077f33aaec6d12b3d
STRAVA_REFRESH_TOKEN=64cef83cc5459bec1ef59999c86175d347d947ce
```

- [ ] **Step 2: Write failing tests**

Create `tests/test_strava.py`:

```python
from unittest.mock import patch, MagicMock
from datetime import date


def test_strava_connect_redirect(client):
    response = client.get("/api/strava/connect", follow_redirects=False)
    assert response.status_code == 307
    assert "strava.com/oauth/authorize" in response.headers["location"]


def test_strava_sync_sin_token(client):
    response = client.post("/api/strava/sync")
    assert response.status_code == 200
    data = response.json()
    # Sin token guardado en DB, usa el de .env
    assert "actividades" in data or "error" in data
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `python -m pytest tests/test_strava.py -v`
Expected: FAIL — 404

- [ ] **Step 4: Create backend/services/strava.py**

```python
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
    """Intercambia code por tokens."""
    resp = httpx.post(f"{STRAVA_OAUTH}/token", data={
        "client_id": STRAVA_CLIENT_ID,
        "client_secret": STRAVA_CLIENT_SECRET,
        "code": code,
        "grant_type": "authorization_code",
    })
    resp.raise_for_status()
    return resp.json()


def refresh_access_token(refresh_token: str) -> dict:
    """Renueva access token."""
    resp = httpx.post(f"{STRAVA_OAUTH}/token", data={
        "client_id": STRAVA_CLIENT_ID,
        "client_secret": STRAVA_CLIENT_SECRET,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    })
    resp.raise_for_status()
    return resp.json()


def get_activities(access_token: str, after_timestamp: int | None = None, per_page: int = 30) -> list[dict]:
    """Obtiene actividades recientes."""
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
    """Convierte actividad de Strava a formato entry."""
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
```

- [ ] **Step 5: Create backend/routers/strava.py**

```python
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
    """Obtiene tokens de DB o .env como fallback."""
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

    # Actividades de las últimas 48hs
    after = int((datetime.utcnow() - timedelta(hours=48)).timestamp())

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

        # Anti-duplicado: buscar por strava_id
        existente = db.query(Entry).filter(
            Entry.fuente == "strava",
            Entry.fecha == fecha_act,
        ).all()
        ids_existentes = [e.datos.get("strava_id") for e in existente if isinstance(e.datos, dict)]
        if strava_id in ids_existentes:
            continue

        # Anti-duplicado: buscar entry manual con km similar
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
                    # Actualizar con datos de Strava (más preciso)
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
```

- [ ] **Step 6: Register router in main.py**

Update `backend/main.py` imports:

```python
from backend.routers import entries, stats, strava

app.include_router(entries.router)
app.include_router(stats.router)
app.include_router(strava.router)
```

- [ ] **Step 7: Run tests**

Run: `python -m pytest tests/test_strava.py -v`
Expected: ALL PASS

- [ ] **Step 8: Commit**

```bash
git add backend/services/strava.py backend/routers/strava.py tests/test_strava.py backend/main.py .env
git commit -m "feat: Strava integration — OAuth, sync, anti-duplicado"
```

---

### Task 6: Config Router & Seed Defaults

**Files:**
- Create: `backend/routers/config.py`
- Modify: `backend/main.py` (add router + seed)

- [ ] **Step 1: Create backend/routers/config.py**

```python
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from backend.database import get_db
from backend.models import Config

router = APIRouter(prefix="/api/config", tags=["config"])

DEFAULTS = {
    "meta_hora_madrugar": "07:00",
    "meta_horas_maestria": "2",
    "meta_horas_programar": "2",
    "presupuesto_diario": "20000",
    "meta_km_semanal": "20",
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
```

- [ ] **Step 2: Update backend/main.py — add config router and seed**

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine, Base, SessionLocal
from backend.routers import entries, stats, strava, config

Base.metadata.create_all(bind=engine)

# Seed config defaults
db = SessionLocal()
config.seed_defaults(db)
db.close()

app = FastAPI(title="Lock In")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(entries.router)
app.include_router(stats.router)
app.include_router(strava.router)
app.include_router(config.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
```

- [ ] **Step 3: Run all tests**

Run: `python -m pytest tests/ -v`
Expected: ALL PASS

- [ ] **Step 4: Commit**

```bash
git add backend/routers/config.py backend/main.py
git commit -m "feat: config router with defaults seeding"
```

---

### Task 7: Frontend Setup — React + Vite + Theme

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/index.html`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tsconfig.json`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/theme.css`
- Create: `frontend/src/types.ts`
- Create: `frontend/src/api.ts`

- [ ] **Step 1: Create frontend/package.json**

```json
{
  "name": "lock-in",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
```

- [ ] **Step 2: Create frontend/vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
  build: {
    outDir: 'dist',
  },
})
```

- [ ] **Step 3: Create frontend/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Create frontend/index.html**

```html
<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Lock In</title>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔥</text></svg>">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create frontend/src/types.ts**

```typescript
export interface EntryIn {
  categoria: string
  tipo: string
  datos: Record<string, any>
  texto_original?: string
  fuente: string
}

export interface EntryOut {
  id: number
  timestamp: string
  fecha: string
  categoria: string
  tipo: string
  datos: Record<string, any>
  texto_original: string | null
  fuente: string
}

export interface StatsToday {
  fecha: string
  score_total: number
  scores_por_categoria: Record<string, number>
  streaks: Record<string, { actual: number; max: number }>
  entries_hoy: EntryOut[]
  config: Record<string, any>
}

export interface DiaWeek {
  fecha: string
  dia_semana: string
  score: number
  completado: boolean
}

export interface StatsWeek {
  dias: DiaWeek[]
  promedio: number
  nivel: string
}

export interface Achievement {
  nombre: string
  descripcion: string
  desbloqueado: boolean
  progreso?: string
}

export interface CategoriaInfo {
  key: string
  nombre: string
  emoji: string
  datoLabel: (entries: EntryOut[], config: Record<string, any>) => string
  peso: number
}
```

- [ ] **Step 6: Create frontend/src/api.ts**

```typescript
import type { StatsToday, StatsWeek, Achievement, EntryIn } from './types'

const BASE = '/api'

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!resp.ok) throw new Error(`API error: ${resp.status}`)
  return resp.json()
}

export async function getStatsToday(): Promise<StatsToday> {
  return fetchJson('/stats/today')
}

export async function getStatsWeek(): Promise<StatsWeek> {
  return fetchJson('/stats/week')
}

export async function getAchievements(): Promise<Achievement[]> {
  return fetchJson('/stats/achievements')
}

export async function postEntries(entries: EntryIn[], fecha?: string): Promise<any> {
  return fetchJson('/entries/bulk', {
    method: 'POST',
    body: JSON.stringify({ entries, fecha }),
  })
}

export async function deleteEntry(id: number): Promise<any> {
  return fetchJson(`/entries/${id}`, { method: 'DELETE' })
}

export async function syncStrava(): Promise<any> {
  return fetchJson('/strava/sync', { method: 'POST' })
}

export async function getConfig(): Promise<Record<string, string>> {
  return fetchJson('/config')
}
```

- [ ] **Step 7: Create frontend/src/theme.css**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --bg: #111111;
  --card: #1a1a1a;
  --border: #222222;
  --text: #ffffff;
  --text-secondary: #888888;
  --text-muted: #555555;
  --fire-start: #ff6b2b;
  --fire-mid: #ff8c42;
  --fire-end: #ffb347;
  --fire-glow: rgba(255, 107, 43, 0.3);
  --success: #4caf50;
  --bar-empty: #222222;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}

.label {
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 2px;
}

.fire-gradient {
  background: linear-gradient(90deg, var(--fire-start), var(--fire-mid));
}

.fire-gradient-full {
  background: linear-gradient(90deg, var(--fire-start), var(--fire-end));
  box-shadow: 0 0 8px var(--fire-glow);
}

.bar-track {
  background: var(--bar-empty);
  border-radius: 3px;
  height: 3px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease, background 0.6s ease;
}

.bar-cold {
  background: #444;
}

.bar-warm {
  background: linear-gradient(90deg, var(--fire-start), var(--fire-mid));
}

.bar-hot {
  background: linear-gradient(90deg, var(--fire-start), var(--fire-end));
  box-shadow: 0 0 8px var(--fire-glow);
}

/* Layout */
.app {
  max-width: 1200px;
  margin: 0 auto;
}

/* Cards grid */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding: 0 24px 20px;
}

@media (max-width: 1024px) {
  .cards-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .cards-grid {
    grid-template-columns: repeat(2, 1fr);
    padding: 0 16px 16px;
  }

  .score-banner {
    flex-direction: column;
    gap: 16px;
  }

  .score-banner-stats {
    justify-content: space-around;
    width: 100%;
  }
}

@media (max-width: 480px) {
  .cards-grid {
    gap: 8px;
    padding: 0 12px 12px;
  }
}
```

- [ ] **Step 8: Create frontend/src/main.tsx**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './theme.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

- [ ] **Step 9: Create frontend/src/App.tsx (placeholder)**

```tsx
import { useState, useEffect } from 'react'
import { getStatsToday, getStatsWeek } from './api'
import type { StatsToday, StatsWeek } from './types'

export default function App() {
  const [stats, setStats] = useState<StatsToday | null>(null)
  const [week, setWeek] = useState<StatsWeek | null>(null)

  useEffect(() => {
    getStatsToday().then(setStats).catch(console.error)
    getStatsWeek().then(setWeek).catch(console.error)
  }, [])

  if (!stats) return <div style={{ color: '#888', padding: 40 }}>Cargando...</div>

  return (
    <div className="app">
      <h1 style={{ padding: 24, fontWeight: 300, fontSize: 20 }}>lock in</h1>
      <p style={{ padding: '0 24px', color: '#888' }}>
        Score: {stats.score_total}/100 — Cargando dashboard...
      </p>
    </div>
  )
}
```

- [ ] **Step 10: Install frontend dependencies and verify build**

Run:
```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker/frontend && npm install
```
Expected: node_modules created, no errors

- [ ] **Step 11: Commit**

```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker
git add frontend/
git commit -m "feat: frontend setup — React, Vite, theme, API client"
```

---

### Task 8: Frontend Components — Full Dashboard

**Files:**
- Create: `frontend/src/components/TopBar.tsx`
- Create: `frontend/src/components/ScoreBanner.tsx`
- Create: `frontend/src/components/QuickInput.tsx`
- Create: `frontend/src/components/CategoryCard.tsx`
- Create: `frontend/src/components/WeekHeatmap.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create frontend/src/components/TopBar.tsx**

```tsx
interface Props {
  streakGeneral: number
}

export default function TopBar({ streakGeneral }: Props) {
  const hoy = new Date()
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  const fechaStr = `${dias[hoy.getDay()]} ${hoy.getDate()} ${meses[hoy.getMonth()]}`

  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '16px 24px', borderBottom: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 20, fontWeight: 300, letterSpacing: -0.5 }}>lock in</span>
        {streakGeneral > 0 && (
          <span style={{
            fontSize: 10, color: 'var(--fire-mid)', textTransform: 'uppercase',
            letterSpacing: 2, border: '1px solid rgba(255,140,66,0.3)',
            padding: '2px 8px', borderRadius: 3,
          }}>
            day {streakGeneral}
          </span>
        )}
      </div>
      <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{fechaStr}</span>
    </div>
  )
}
```

- [ ] **Step 2: Create frontend/src/components/ScoreBanner.tsx**

```tsx
interface Props {
  score: number
  scoreAyer?: number
  streakGeneral: number
  habitosCompletados: number
  habitosTotal: number
  nivelSemanal: string
}

export default function ScoreBanner({ score, scoreAyer, streakGeneral, habitosCompletados, habitosTotal, nivelSemanal }: Props) {
  const delta = scoreAyer !== undefined ? score - scoreAyer : null

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '20px 24px',
      background: 'linear-gradient(135deg, rgba(255,107,43,0.08), rgba(255,140,66,0.03))',
    }} className="score-banner">
      <div>
        <div className="label" style={{ marginBottom: 4 }}>Score de hoy</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontSize: 42, fontWeight: 200 }}>{score}</span>
          <span style={{ fontSize: 14, color: 'var(--fire-mid)' }}>/100</span>
          {delta !== null && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>
              {delta >= 0 ? '↑' : '↓'} {Math.abs(delta)} vs ayer
            </span>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 20, textAlign: 'center' }} className="score-banner-stats">
        <div>
          <div style={{ fontSize: 22, color: 'var(--fire-mid)', fontWeight: 300 }}>🔥 {streakGeneral}</div>
          <div className="label" style={{ marginTop: 2 }}>Racha</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 300 }}>{habitosCompletados}/{habitosTotal}</div>
          <div className="label" style={{ marginTop: 2 }}>Hábitos</div>
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 300 }}>{nivelSemanal}</div>
          <div className="label" style={{ marginTop: 2 }}>Semana</div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create frontend/src/components/QuickInput.tsx**

```tsx
import { useState } from 'react'

interface Props {
  onSubmit: (texto: string) => void
}

export default function QuickInput({ onSubmit }: Props) {
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!texto.trim()) return
    setEnviando(true)
    onSubmit(texto.trim())
    setTexto('')
    setEnviando(false)
  }

  return (
    <form onSubmit={handleSubmit} style={{ padding: '16px 24px' }}>
      <div style={{
        background: 'var(--card)', border: '1px solid var(--border)',
        borderRadius: 8, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <span style={{ color: 'var(--fire-mid)', fontSize: 14, flexShrink: 0 }}>+</span>
        <input
          value={texto}
          onChange={e => setTexto(e.target.value)}
          placeholder='Registrar algo... "corrí 5km" "gasté 2k en almuerzo"'
          disabled={enviando}
          style={{
            background: 'none', border: 'none', outline: 'none', color: 'var(--text)',
            fontSize: 14, fontWeight: 300, width: '100%', fontFamily: 'inherit',
          }}
        />
        {texto.trim() && (
          <button type="submit" style={{
            background: 'var(--fire-start)', color: '#fff', border: 'none',
            borderRadius: 4, padding: '6px 12px', fontSize: 12, cursor: 'pointer',
            fontWeight: 600, flexShrink: 0,
          }}>
            OK
          </button>
        )}
      </div>
    </form>
  )
}
```

- [ ] **Step 4: Create frontend/src/components/CategoryCard.tsx**

```tsx
import type { EntryOut } from '../types'

interface Props {
  nombre: string
  emoji: string
  dato: string
  score: number
  peso: number
  streak: number
  detalle?: string
}

export default function CategoryCard({ nombre, emoji, dato, score, peso, streak, detalle }: Props) {
  const porcentaje = peso > 0 ? Math.round((score / peso) * 100) : 0
  const barClass = porcentaje >= 80 ? 'bar-hot' : porcentaje >= 40 ? 'bar-warm' : 'bar-cold'

  return (
    <div style={{
      background: 'var(--card)', borderRadius: 8, padding: 16,
      border: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span className="label">{nombre}</span>
        <span style={{ fontSize: 14 }}>{emoji}</span>
      </div>
      <div style={{ fontSize: 24, fontWeight: 300, marginBottom: 8, color: porcentaje >= 80 ? 'var(--fire-mid)' : 'var(--text)' }}>
        {dato}
      </div>
      <div className="bar-track" style={{ marginBottom: 8 }}>
        <div className={`bar-fill ${barClass}`} style={{ width: `${porcentaje}%` }} />
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
        {streak > 0 && `🔥 ${streak} días`}
        {streak > 0 && detalle && ' · '}
        {detalle}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Create frontend/src/components/WeekHeatmap.tsx**

```tsx
import type { DiaWeek } from '../types'

interface Props {
  dias: DiaWeek[]
}

export default function WeekHeatmap({ dias }: Props) {
  const getColor = (score: number, completado: boolean) => {
    if (!completado) return { bg: '#222', text: '#444' }
    if (score >= 85) return { bg: 'linear-gradient(135deg, #ff6b2b, #ffb347)', text: '#fff' }
    if (score >= 70) return { bg: 'linear-gradient(135deg, #ff6b2b, #ff8c42)', text: '#fff' }
    if (score >= 50) return { bg: 'rgba(255,107,43,0.3)', text: '#ff8c42' }
    if (score > 0) return { bg: 'rgba(255,107,43,0.15)', text: '#666' }
    return { bg: '#222', text: '#444' }
  }

  return (
    <div style={{ padding: '0 24px 20px' }}>
      <div style={{
        background: 'var(--card)', borderRadius: 8, padding: 16,
        border: '1px solid var(--border)',
      }}>
        <div className="label" style={{ marginBottom: 12 }}>Esta semana</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, textAlign: 'center' }}>
          {dias.map(d => {
            const color = getColor(d.score, d.completado)
            return (
              <div key={d.fecha}>
                <div style={{ fontSize: 9, color: 'var(--text-muted)', marginBottom: 6 }}>{d.dia_semana}</div>
                <div style={{
                  width: 36, height: 36, background: color.bg, borderRadius: 6,
                  margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, color: color.text, fontWeight: 600,
                }}>
                  {d.completado ? d.score : '—'}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Update frontend/src/App.tsx — full dashboard**

```tsx
import { useState, useEffect, useCallback } from 'react'
import { getStatsToday, getStatsWeek, postEntries } from './api'
import type { StatsToday, StatsWeek, EntryOut } from './types'
import TopBar from './components/TopBar'
import ScoreBanner from './components/ScoreBanner'
import QuickInput from './components/QuickInput'
import CategoryCard from './components/CategoryCard'
import WeekHeatmap from './components/WeekHeatmap'

const CATEGORIAS = [
  { key: 'gym_running', nombre: 'Gym & Running', emoji: '🏋️', peso: 15 },
  { key: 'finanzas', nombre: 'Finanzas', emoji: '💰', peso: 5 },
  { key: 'maestria', nombre: 'Maestría', emoji: '📚', peso: 15 },
  { key: 'comer_bien', nombre: 'Comer bien', emoji: '🥗', peso: 15 },
  { key: 'programar', nombre: 'Programar', emoji: '💻', peso: 15 },
  { key: 'aprender', nombre: 'Aprender', emoji: '🧠', peso: 10 },
  { key: 'no_bedrotting', nombre: 'No Bedrotting', emoji: '🚫🛏️', peso: 10 },
  { key: 'madrugar', nombre: 'Madrugar', emoji: '⏰', peso: 15 },
]

function getDatoLabel(cat: string, entries: EntryOut[], config: Record<string, any>): string {
  const catEntries = entries.filter(e => e.categoria === cat)
  if (catEntries.length === 0) return '—'

  switch (cat) {
    case 'gym_running': {
      const running = catEntries.find(e => e.tipo === 'running')
      if (running) return `${running.datos.km || 0} km`
      return `${catEntries.length} sesión`
    }
    case 'finanzas': {
      const total = catEntries.reduce((s, e) => s + (e.datos.monto || 0), 0)
      return `$${(total / 1000).toFixed(1)}k`
    }
    case 'maestria':
    case 'programar': {
      const horas = catEntries.reduce((s, e) => s + (e.datos.horas || 0), 0)
      return `${horas} hs`
    }
    case 'comer_bien':
      return `${catEntries.length} comida${catEntries.length > 1 ? 's' : ''}`
    case 'aprender': {
      const min = catEntries.reduce((s, e) => s + (e.datos.minutos || 0) + (e.datos.horas || 0) * 60, 0)
      return min >= 60 ? `${(min / 60).toFixed(1)} hs` : `${min} min`
    }
    case 'no_bedrotting':
      return catEntries[0]?.datos.cumplido ? '✓' : '✗'
    case 'madrugar':
      return catEntries[0]?.datos.hora || '—'
    default:
      return '—'
  }
}

export default function App() {
  const [stats, setStats] = useState<StatsToday | null>(null)
  const [week, setWeek] = useState<StatsWeek | null>(null)

  const cargar = useCallback(() => {
    getStatsToday().then(setStats).catch(console.error)
    getStatsWeek().then(setWeek).catch(console.error)
  }, [])

  useEffect(() => { cargar() }, [cargar])

  const handleQuickInput = async (texto: string) => {
    // Desde la web, el input rápido crea una entry genérica
    // El parseo inteligente lo hace el skill de Claude Code
    // Acá intentamos detectar la categoría básica
    await postEntries([{
      categoria: 'aprender',
      tipo: 'nota',
      datos: { texto },
      texto_original: texto,
      fuente: 'manual',
    }])
    cargar()
  }

  if (!stats) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '100vh', color: 'var(--text-muted)',
      }}>
        Cargando...
      </div>
    )
  }

  const streakGeneral = Math.max(...Object.values(stats.streaks).map(s => s.actual), 0)
  const habitosCompletados = Object.entries(stats.scores_por_categoria)
    .filter(([_, score]) => score > 0).length

  return (
    <div className="app">
      <TopBar streakGeneral={streakGeneral} />
      <ScoreBanner
        score={stats.score_total}
        streakGeneral={streakGeneral}
        habitosCompletados={habitosCompletados}
        habitosTotal={8}
        nivelSemanal={week?.nivel || '—'}
      />
      <QuickInput onSubmit={handleQuickInput} />
      <div className="cards-grid">
        {CATEGORIAS.map(cat => (
          <CategoryCard
            key={cat.key}
            nombre={cat.nombre}
            emoji={cat.emoji}
            dato={getDatoLabel(cat.key, stats.entries_hoy, stats.config)}
            score={stats.scores_por_categoria[cat.key] || 0}
            peso={cat.peso}
            streak={stats.streaks[cat.key]?.actual || 0}
          />
        ))}
      </div>
      {week && <WeekHeatmap dias={week.dias} />}
    </div>
  )
}
```

- [ ] **Step 7: Build frontend to verify**

Run:
```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker/frontend && npm run build
```
Expected: `dist/` folder created with built assets

- [ ] **Step 8: Commit**

```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker
git add frontend/src/components/ frontend/src/App.tsx
git commit -m "feat: dashboard components — TopBar, ScoreBanner, QuickInput, CategoryCard, WeekHeatmap"
```

---

### Task 9: Serve Frontend from FastAPI + start.bat

**Files:**
- Modify: `backend/main.py` (mount static files)
- Modify: `start.bat` (rename from life-tracker.md)

- [ ] **Step 1: Update backend/main.py to serve static files**

Add at the end of `backend/main.py`, after all routers:

```python
import os
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Serve frontend build
frontend_dist = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        file_path = os.path.join(frontend_dist, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
```

- [ ] **Step 2: Create start.bat**

```batch
@echo off
echo ========================================
echo    LOCK IN - Iniciando...
echo ========================================
echo.

:: Verificar Python
python --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python no esta instalado o no esta en el PATH.
    pause
    exit /b 1
)

:: Ir al directorio del script
cd /d "%~dp0"

:: Crear venv si no existe
if not exist "venv" (
    echo Creando entorno virtual...
    python -m venv venv
)

:: Activar venv e instalar dependencias
echo Instalando dependencias...
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet

:: Crear carpeta data si no existe
if not exist "data" mkdir data

:: Build frontend si no existe dist
if not exist "frontend\dist" (
    echo Buildeando frontend...
    cd frontend
    call npm install --silent
    call npm run build
    cd ..
)

:: Iniciar el servidor
echo.
echo Iniciando servidor en http://localhost:8000
echo Desde el celu: http://TU-IP-LOCAL:8000
echo.
echo Para detener, cerra esta ventana.
echo ========================================
echo.

:: Abrir browser
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:8000"

:: Iniciar FastAPI
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

- [ ] **Step 3: Run the full stack and verify**

Run:
```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker && python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 &
sleep 2 && curl -s http://localhost:8000/api/health
```
Expected: `{"status":"ok"}`

- [ ] **Step 4: Run all tests**

Run: `python -m pytest tests/ -v`
Expected: ALL PASS

- [ ] **Step 5: Commit**

```bash
git add backend/main.py start.bat
git commit -m "feat: serve frontend from FastAPI, add start.bat"
```

---

### Task 10: Claude Code `/track` Skill

**Files:**
- Create: `.claude/skills/track.md`

- [ ] **Step 1: Create .claude/skills/track.md**

```markdown
---
name: track
description: Registra actividades de vida en Lock In tracker. Parsea lenguaje natural y envía entries a la API local. Subcomandos: status, week, undo.
---

Sos el skill `/track` del Life Tracker "Lock In". Tu trabajo es parsear lo que el usuario te dice en lenguaje natural y registrarlo en la API.

## Categorías válidas

| Categoría key | Nombre | Tipos | Datos esperados |
|---------------|--------|-------|-----------------|
| gym_running | Gym & Running | running, gym, cycling | km, tiempo_min, ejercicio |
| comer_bien | Comer bien | comida | descripcion, sana (bool) |
| finanzas | Finanzas | gasto, ingreso | monto (número), concepto |
| maestria | Maestría | estudio | horas, tema |
| aprender | Aprender | sesion, lectura, curso | minutos o horas, tema |
| programar | Programar | codigo | horas, proyecto |
| no_bedrotting | No Bedrotting | check | cumplido (bool) |
| madrugar | Madrugar | hora | hora (formato "HH:MM") |

## Comportamiento principal

Cuando el usuario escribe `/track <texto>`:

1. Parseá el texto e identificá qué categorías y datos contiene
2. Armá un JSON con el formato de abajo
3. Usá el Bash tool para hacer el POST:

```bash
curl -s -X POST http://localhost:8000/api/entries/bulk \
  -H "Content-Type: application/json" \
  -d '<JSON>'
```

4. Mostrá la confirmación con este formato:

```
✅ Registrado:
  <emoji> <Categoría>: <detalle>
  ...

  📊 Score parcial: X/100
```

5. Después del POST, hacé un GET para obtener el score actualizado:

```bash
curl -s http://localhost:8000/api/stats/today
```

## Formato del POST

```json
{
  "entries": [
    {
      "categoria": "<key>",
      "tipo": "<tipo>",
      "datos": { ... },
      "texto_original": "<fragmento original del usuario>",
      "fuente": "skill"
    }
  ]
}
```

## Reglas de parseo

- "corrí/corri X km" → gym_running, tipo running, datos: {km: X}
- "corrí X km en Y min" → gym_running, tipo running, datos: {km: X, tiempo_min: Y}
- "fui al gym" / "entrené" → gym_running, tipo gym, datos: {ejercicio: "general"}
- "almorcé/comí/cené <comida>" → comer_bien, tipo comida, datos: {descripcion: "<comida>", sana: <inferir>}
  - Sana = true para: ensalada, pollo, verdura, fruta, avena, huevo, pescado, arroz con pollo
  - Sana = false para: pizza, hamburguesa, helado, facturas, empanadas fritas, papas fritas
  - Si no es claro, poner sana: true por defecto
- "gasté $X en <concepto>" → finanzas, tipo gasto, datos: {monto: X, concepto: "<concepto>"}
  - Los montos pueden venir como "3k" (= 3000), "15k" (= 15000)
- "estudié X horas <para la maestría>" → maestria, tipo estudio, datos: {horas: X}
- "me levanté a las HH:MM" / "me levanté X:XX" → madrugar, tipo hora, datos: {hora: "HH:MM"}
- "no bedrotteé" / "no estuve en cama" → no_bedrotting, tipo check, datos: {cumplido: true}
- "bedrotteé" / "me quedé en cama" → no_bedrotting, tipo check, datos: {cumplido: false}
- "programé X horas" / "codeé X horas" → programar, tipo codigo, datos: {horas: X}
- "leí sobre X" / "aprendí X" / "vi un video de X" → aprender, tipo sesion, datos: {minutos: 30, tema: "X"} (si no dice duración, asumir 30 min)

## Subcomandos

### `/track status`
```bash
curl -s http://localhost:8000/api/stats/today
```
Mostrá:
```
📊 Lock In — Hoy (<fecha>)
  Score: X/100

  <emoji> <Categoría>: <score>/<peso> pts — <streak> 🔥
  ...

  ❌ Te falta: <categorías con 0 puntos>
```

### `/track week`
```bash
curl -s http://localhost:8000/api/stats/week
```
Mostrá:
```
📅 Semana — Nivel: <nivel>
  Promedio: X/100

  LUN: XX | MAR: XX | MIÉ: XX | JUE: XX | VIE: XX | SÁB: XX | DOM: --
```

### `/track undo`
```bash
curl -s -X DELETE http://localhost:8000/api/entries/last
```
Mostrá qué entry se borró.

## Importante

- Siempre usar `fuente: "skill"` en las entries
- Si el texto tiene múltiples actividades, crear múltiples entries en un solo POST bulk
- Los montos en pesos argentinos, sin centavos
- Las horas en formato 24hs
- Si no entendés algo del texto, preguntale al usuario
```

- [ ] **Step 2: Commit**

```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker
mkdir -p .claude/skills
git add .claude/skills/track.md
git commit -m "feat: /track skill for Claude Code — natural language life tracking"
```

---

### Task 11: End-to-End Verification

- [ ] **Step 1: Start the backend**

Run:
```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 &
```

- [ ] **Step 2: Test API health**

Run: `curl -s http://localhost:8000/api/health`
Expected: `{"status":"ok"}`

- [ ] **Step 3: Test creating entries via API (simulating /track)**

Run:
```bash
curl -s -X POST http://localhost:8000/api/entries/bulk \
  -H "Content-Type: application/json" \
  -d '{"entries":[{"categoria":"gym_running","tipo":"running","datos":{"km":5,"tiempo_min":28},"texto_original":"corrí 5km en 28 min","fuente":"skill"},{"categoria":"madrugar","tipo":"hora","datos":{"hora":"07:15"},"texto_original":"me levanté 7:15","fuente":"skill"},{"categoria":"comer_bien","tipo":"comida","datos":{"descripcion":"ensalada con pollo","sana":true},"texto_original":"almorcé ensalada con pollo","fuente":"skill"}]}'
```
Expected: `{"cantidad": 3, "entries": [...]}`

- [ ] **Step 4: Test stats today**

Run: `curl -s http://localhost:8000/api/stats/today | python -m json.tool`
Expected: JSON with score_total > 0, entries_hoy with 3 entries

- [ ] **Step 5: Test stats week**

Run: `curl -s http://localhost:8000/api/stats/week | python -m json.tool`
Expected: JSON with dias array, promedio, nivel

- [ ] **Step 6: Build frontend and test full stack**

Run:
```bash
cd /mnt/c/Users/aggonzalez/Desktop/tracker/frontend && npm run build
```
Then open http://localhost:8000 in browser. Expected: Dark dashboard with "lock in" header, score, and category cards.

- [ ] **Step 7: Run full test suite**

Run: `cd /mnt/c/Users/aggonzalez/Desktop/tracker && python -m pytest tests/ -v`
Expected: ALL PASS

- [ ] **Step 8: Final commit**

```bash
git add -A
git commit -m "feat: Lock In v1 — complete life tracker with dashboard, API, and /track skill"
```
