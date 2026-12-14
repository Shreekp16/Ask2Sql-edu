"""Read-only SQL validation using the SQLGlot AST."""
from dataclasses import dataclass, field

import sqlglot
from sqlglot import exp
from sqlglot.errors import SqlglotError
from sqlglot.optimizer.qualify import qualify
from sqlglot.optimizer.scope import traverse_scope

DIALECTS = {"sqlite": "sqlite", "postgresql": "postgres", "mysql": "mysql"}
FORBIDDEN = tuple(getattr(exp, n) for n in (
    "Insert", "Update", "Delete", "Drop", "Create", "Alter", "AlterTable", "Command",
    "Into", "Lock", "Pragma", "Set", "Merge", "TruncateTable") if hasattr(exp, n))
# Functions SQLGlot does not recognise are rejected unless listed here.
SAFE_UNKNOWN_FUNCTIONS = {"julianday", "strftime", "printf", "total", "datetime"}


@dataclass
class ValidationResult:
    ok: bool
    sql: str | None = None
    errors: list[str] = field(default_factory=list)


def _fail(message: str) -> ValidationResult:
    return ValidationResult(False, errors=[message])


def validate(sql: str, schema: dict[str, dict[str, str]], dialect: str = "sqlite",
             max_rows: int = 500) -> ValidationResult:
    """schema is {table: {column: type}}. Returns SQL that is safe to run read-only."""
    if dialect not in DIALECTS:
        return _fail(f"Unsupported dialect: {dialect}")
    read = DIALECTS[dialect]
    schema = {t.lower(): {c.lower(): v for c, v in cols.items()} for t, cols in schema.items()}
    try:
        statements = [s for s in sqlglot.parse(sql, read=read) if s is not None]
        if len(statements) != 1:
            return _fail("Exactly one SQL statement is required")
        tree = statements[0]
        if not isinstance(tree, exp.Query) or next(tree.find_all(*FORBIDDEN), None):
            return _fail("Only read-only SELECT queries are allowed")
        for func in tree.find_all(exp.Anonymous):
            if func.name.lower() not in SAFE_UNKNOWN_FUNCTIONS:
                return _fail(f"Function not allowed: {func.name}")

        qualified = qualify(tree.copy(), schema=schema, dialect=read,
                            validate_qualify_columns=True)
        for scope in traverse_scope(qualified):
            for source in scope.sources.values():
                if isinstance(source, exp.Table) and (
                        source.db or source.catalog or source.name.lower() not in schema):
                    return _fail(f"Unknown or forbidden table: {source.sql()}")
            for column in scope.columns:
                source = scope.sources.get(column.table)
                if isinstance(source, exp.Table) and \
                        column.name.lower() not in schema.get(source.name.lower(), {}):
                    return _fail(f"Unknown column: {column.name}")

        limit = tree.args.get("limit")
        value = limit.args.get("expression") if limit else None
        if not (isinstance(value, exp.Literal) and value.is_int and int(value.this) <= max_rows):
            tree = tree.limit(max_rows)
        return ValidationResult(True, sql=tree.sql(dialect=read))
    except (SqlglotError, ValueError, RecursionError) as error:
        return _fail(f"Invalid SQL: {str(error).splitlines()[0]}")
