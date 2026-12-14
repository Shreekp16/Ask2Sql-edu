"""Fill an EMPTY database with sample data."""
from datetime import date, timedelta
from random import randint

from faker import Faker

from .connection import Base, SessionLocal, engine
from .models import Exam, SchoolClass, Student, StudentMark, Subject

SUBJECTS = ["Mathematics", "Science", "English", "Social Studies", "Computer Science"]


def seed_data(students: int = 100):
    fake = Faker()
    Base.metadata.create_all(engine)
    with SessionLocal.begin() as s:
        if s.query(Student).first():
            print("Database already has students; nothing added")
            return
        classes = [SchoolClass(class_name=f"Class {n}") for n in (8, 9, 10)]
        subjects = [Subject(subject_name=n) for n in SUBJECTS]
        s.add_all(classes + subjects)
        s.flush()
        exams = [Exam(subject_id=x.subject_id, exam_date=date.today() - timedelta(days=d))
                 for x in subjects for d in (90, 30)]
        pupils = [Student(student_name=fake.name(), class_id=classes[i % 3].class_id,
                          email=fake.unique.email()) for i in range(students)]
        s.add_all(exams + pupils)
        s.flush()
        s.add_all(StudentMark(student_id=p.student_id, exam_id=e.exam_id, marks=randint(20, 100))
                  for p in pupils for e in exams)
    print("Sample data added")


if __name__ == "__main__":
    seed_data()
