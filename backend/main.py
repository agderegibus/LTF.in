from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine, Base, SessionLocal
from backend.routers import entries, config, stats, strava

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
app.include_router(config.router)
app.include_router(stats.router)
app.include_router(strava.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
