from datetime import datetime, timezone


def utc_now() -> datetime:
    """Timezone-aware current time in UTC."""
    return datetime.now(timezone.utc)


def utc_now_epoch() -> int:
    """Current UTC time as epoch seconds (matches `numeric(10)` audit columns)."""
    return int(utc_now().timestamp())


def utc_now_naive() -> datetime:
    """Current UTC time for `timestamp without time zone` columns."""
    return utc_now().replace(tzinfo=None)


def to_naive_utc(value: datetime) -> datetime:
    """Normalise to naive UTC. Naive inputs are assumed to already be UTC."""
    if value.tzinfo is None:
        return value
    return value.astimezone(timezone.utc).replace(tzinfo=None)


def epoch_to_datetime(epoch_sec: int) -> datetime:
    return datetime.fromtimestamp(int(epoch_sec), tz=timezone.utc)


def epoch_to_datetime_str(epoch_sec: int, fmt: str = "%Y-%m-%d %H:%M:%S UTC") -> str:
    return epoch_to_datetime(epoch_sec).strftime(fmt)
