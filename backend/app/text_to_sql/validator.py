FORBIDDEN = [
    "DROP",
    "DELETE",
    "UPDATE",
    "ALTER",
    "TRUNCATE",
    "INSERT"
]


def validate_sql(sql: str):

    upper_sql = sql.upper()

    for keyword in FORBIDDEN:

        if keyword in upper_sql:
            raise ValueError(
                f"Forbidden SQL detected: {keyword}"
            )

    return True