from sqlalchemy import Column, Date, ForeignKey, Integer, String

from .connection import Base


class SchoolClass(Base):
    __tablename__ = "classes"
    class_id = Column(Integer, primary_key=True)
    class_name = Column(String, nullable=False, unique=True)
    teacher_id = Column(Integer)


class Student(Base):
    __tablename__ = "students"
    student_id = Column(Integer, primary_key=True)
    student_name = Column(String, nullable=False)
    class_id = Column(ForeignKey("classes.class_id"), nullable=False, index=True)
    email = Column(String, unique=True)


class Subject(Base):
    __tablename__ = "subjects"
    subject_id = Column(Integer, primary_key=True)
    subject_name = Column(String, nullable=False, unique=True)


class Exam(Base):
    __tablename__ = "exams"
    exam_id = Column(Integer, primary_key=True)
    subject_id = Column(ForeignKey("subjects.subject_id"), nullable=False, index=True)
    exam_date = Column(Date, nullable=False)


class StudentMark(Base):
    __tablename__ = "student_marks"
    mark_id = Column(Integer, primary_key=True)
    student_id = Column(ForeignKey("students.student_id"), nullable=False, index=True)
    exam_id = Column(ForeignKey("exams.exam_id"), nullable=False, index=True)
    marks = Column(Integer, nullable=False)
