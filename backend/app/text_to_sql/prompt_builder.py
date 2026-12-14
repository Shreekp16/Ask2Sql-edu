def build_prompt(question: str, schema: dict[str, dict[str, str]], dialect: str = "sqlite",
                 relationships: list[str] = ()) -> str:
    tables = "\n".join(
        f"- {table}({', '.join(f'{c} {t}' for c, t in columns.items())})"
        for table, columns in schema.items())
    return f"""You are a {dialect} SQL expert.

Schema:
{tables}

Join keys:
{chr(10).join(relationships)}

Rules:
1. Return ONLY one read-only query (SELECT or WITH ... SELECT), no markdown, no explanation.
2. Use only the tables and columns listed. Use syntax valid for {dialect}.
3. CTEs, subqueries, joins and window functions are allowed when useful.

Question:
{question}
"""
