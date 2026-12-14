"""One-time SQLite migration of the flat student_marks table. Safe to re-run."""
import shutil
import sqlite3
import sys

STEPS = """
BEGIN;
ALTER TABLE student_marks RENAME TO student_marks_legacy;
CREATE TABLE classes(class_id INTEGER PRIMARY KEY, class_name TEXT NOT NULL UNIQUE, teacher_id INTEGER);
CREATE TABLE students(student_id INTEGER PRIMARY KEY, student_name TEXT NOT NULL,
  class_id INTEGER NOT NULL REFERENCES classes(class_id), email TEXT UNIQUE);
CREATE TABLE subjects(subject_id INTEGER PRIMARY KEY, subject_name TEXT NOT NULL UNIQUE);
CREATE TABLE exams(exam_id INTEGER PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects(subject_id), exam_date DATE NOT NULL);
CREATE TABLE student_marks(mark_id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id),
  exam_id INTEGER NOT NULL REFERENCES exams(exam_id), marks INTEGER NOT NULL);
INSERT INTO classes(class_name) SELECT DISTINCT class_name FROM student_marks_legacy;
INSERT INTO subjects(subject_name) SELECT DISTINCT subject FROM student_marks_legacy;
INSERT INTO students SELECT l.student_id, l.student_name, c.class_id,
  'student' || l.student_id || '@example.com'
  FROM student_marks_legacy l JOIN classes c USING(class_name);
INSERT INTO exams(subject_id, exam_date) SELECT DISTINCT s.subject_id, l.exam_date
  FROM student_marks_legacy l JOIN subjects s ON s.subject_name = l.subject;
INSERT INTO student_marks(student_id, exam_id, marks) SELECT l.student_id, e.exam_id, l.marks
  FROM student_marks_legacy l JOIN subjects s ON s.subject_name = l.subject
  JOIN exams e ON e.subject_id = s.subject_id AND e.exam_date = l.exam_date;
CREATE INDEX ix_students_class ON students(class_id);
CREATE INDEX ix_exams_subject ON exams(subject_id);
CREATE INDEX ix_marks_student ON student_marks(student_id);
CREATE INDEX ix_marks_exam ON student_marks(exam_id);
COMMIT;
"""


def migrate(path: str) -> str:
    db = sqlite3.connect(path)
    try:
        columns = [r[1] for r in db.execute("PRAGMA table_info(student_marks)")]
        if "student_name" not in columns:
            return "Nothing to migrate"
        shutil.copy(path, path + ".backup")
        try:
            db.executescript(STEPS)
        except sqlite3.Error:
            db.rollback()
            raise
        count = db.execute("SELECT COUNT(*) FROM student_marks").fetchone()[0]
        return f"Migrated {count} marks; backup at {path}.backup"
    finally:
        db.close()


if __name__ == "__main__":
    print(migrate(sys.argv[1] if len(sys.argv) > 1 else "student.db"))
