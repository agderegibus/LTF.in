from datetime import date, datetime
from sqlalchemy import Integer, String, Text, Date, DateTime, JSON, Float
from sqlalchemy.orm import Mapped, mapped_column
from backend.database import Base
from backend.timezone import now_arg


class Entry(Base):
    __tablename__ = "entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=now_arg)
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
