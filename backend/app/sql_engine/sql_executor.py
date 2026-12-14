"""Validate, then execute in a read-only session with a timeout."""
import time

from sqlalchemy import inspect, text

from .validator import validate


class QueryRejected(ValueError):
    pass


def load_schema(engine) -> dict[str, dict[str, str]]:
    inspector = inspect(engine)
    return {t: {c["name"]: str(c["type"]) for c in inspector.get_columns(t)}
            for t in inspector.get_table_names() if not t.endswith("_legacy")}


def execute_readonly(engine, sql: str, max_rows: int = 500, timeout_s: float = 5.0) -> dict:
    dialect = engine.dialect.name
    checked = validate(sql, load_schema(engine), dialect, max_rows)
    if not checked.ok:
        raise QueryRejected("; ".join(checked.errors))
    start = time.perf_counter()
    with engine.connect() as conn:
        raw = conn.connection.dbapi_connection
        try:
            if dialect == "sqlite":
                conn.exec_driver_sql("PRAGMA query_only = ON")
                deadline = time.monotonic() + timeout_s
                raw.set_progress_handler(lambda: time.monotonic() > deadline, 1000)
            elif dialect == "postgresql":
                conn.exec_driver_sql("SET TRANSACTION READ ONLY")
                conn.exec_driver_sql(f"SET LOCAL statement_timeout = {int(timeout_s * 1000)}")
            else:  # mysql
                conn.exec_driver_sql(f"SET SESSION max_execution_time = {int(timeout_s * 1000)}")
                conn.exec_driver_sql("SET SESSION TRANSACTION READ ONLY")
                conn.commit()
            result = conn.execute(text(checked.sql.replace(":", r"\:")))
            columns = list(result.keys())
            rows = [dict(zip(columns, r)) for r in result.fetchmany(max_rows)]
        finally:
            conn.rollback()
            if dialect == "sqlite":
                raw.set_progress_handler(None, 0)
                conn.exec_driver_sql("PRAGMA query_only = OFF")
            elif dialect == "mysql":
                conn.invalidate()  # do not return a read-only session to the pool
    return {"sql": checked.sql, "columns": columns, "rows": rows,
            "execution_ms": round((time.perf_counter() - start) * 1000, 2)}


def load_relationships(engine) -> list[str]:
    inspector = inspect(engine)
    return [f"{t}.{fk['constrained_columns'][0]} = {fk['referred_table']}.{fk['referred_columns'][0]}"
            for t in load_schema(engine) for fk in inspector.get_foreign_keys(t)]
