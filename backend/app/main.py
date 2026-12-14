from fastapi import FastAPI

from .api.query import router as query_router
from .api.students import router as student_router

app = FastAPI(title="Student Performance Analytics")
app.include_router(student_router)
app.include_router(query_router)


@app.get("/")
def home():
    return {"message": "Student Performance Analytics API"}
