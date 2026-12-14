
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.query import router as query_router
from .api.students import router as student_router

app = FastAPI(
    title="Student Performance Analytics",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Allow requests from the deployed frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://ask2sql-edu-frontend.onrender.com"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(student_router)
app.include_router(query_router)


@app.get("/")
def home():
    return {"message": "Student Performance Analytics API"}
