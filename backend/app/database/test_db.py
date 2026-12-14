from .connection import SessionLocal
from .models import StudentMarks

db = SessionLocal()

students = db.query(StudentMarks).limit(5).all()

for student in students:
    print(
        student.student_id,
        student.student_name,
        student.subject,
        student.marks
    )

db.close()