from datetime import datetime, date, timezone, timedelta

# Argentina is UTC-3
ARG_TZ = timezone(timedelta(hours=-3))


def now_arg() -> datetime:
    return datetime.now(ARG_TZ)


def today_arg() -> date:
    return now_arg().date()
