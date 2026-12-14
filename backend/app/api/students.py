from fastapi import APIRouter
from sqlalchemy import select

from ..database.connection import SessionLocal
from ..database.models import Exam, SchoolClass, Student, StudentMark, Subject

router = APIRouter()


@router.get("/students")
def get_students():
    query = (select(Student.student_id, Student.student_name, SchoolClass.class_name,
                    Subject.subject_name.label("subject"), StudentMark.marks)
             .join(SchoolClass, SchoolClass.class_id == Student.class_id)
             .join(StudentMark, StudentMark.student_id == Student.student_id)
             .join(Exam, Exam.exam_id == StudentMark.exam_id)
             .join(Subject, Subject.subject_id == Exam.subject_id))
    with SessionLocal() as db:
        return [dict(row._mapping) for row in db.execute(query)]
