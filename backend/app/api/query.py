import logging

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..database.connection import engine
from ..open_ui.dsl_generator import OpenUIDSLGenerator
from ..open_ui.ui_planner import generate_ui_plan
from ..sql_engine.sql_executor import QueryRejected, execute_readonly, load_relationships, load_schema
from ..text_to_sql.groq_client import generate_sql
from ..text_to_sql.prompt_builder import build_prompt

router = APIRouter()
log = logging.getLogger(__name__)


class QueryRequest(BaseModel):
    question: str = Field(min_length=1, max_length=1000)


@router.post("/query")
def run_query(payload: QueryRequest):
    try:
        prompt = build_prompt(payload.question, load_schema(engine), engine.dialect.name, load_relationships(engine))
        sql = generate_sql(prompt)
        outcome = execute_readonly(engine, sql)
    except QueryRejected as error:
        raise HTTPException(400, f"Query rejected: {error}")
    except Exception:
        log.exception("Query failed")
        raise HTTPException(502, "The query could not be completed")

    ui_plan = dsl = None
    if outcome["rows"]:
        try:
            ui_plan = generate_ui_plan(payload.question, outcome["sql"],
                                       outcome["columns"], outcome["rows"])
            dsl = OpenUIDSLGenerator().generate(ui_plan, outcome["rows"])
        except Exception:
            log.exception("UI planning failed")  # the frontend still gets the rows

    return {"question": payload.question, "generated_sql": outcome["sql"],
            "result": outcome["rows"], "ui_plan": ui_plan, "open_ui_dsl": dsl,
            "dialect": engine.dialect.name, "columns": outcome["columns"],
            "execution_ms": outcome["execution_ms"]}
