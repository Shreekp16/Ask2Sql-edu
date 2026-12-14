import pytest
from sqlalchemy import create_engine

from backend.app.sql_engine.sql_executor import QueryRejected, execute_readonly


@pytest.fixture
def engine(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 't.db'}")
    with engine.begin() as c:
        c.exec_driver_sql("CREATE TABLE student_marks (student_id INTEGER, class_name TEXT, marks INTEGER)")
        c.exec_driver_sql("INSERT INTO student_marks VALUES (1,'8',70),(2,'8',90),(3,'9',60)")
    return engine


@pytest.mark.parametrize("sql", [
    "SELECT class_name, AVG(marks) a FROM student_marks GROUP BY class_name HAVING AVG(marks) > 50",
    "WITH r AS (SELECT student_id, RANK() OVER (PARTITION BY class_name ORDER BY marks DESC) k "
    "FROM student_marks) SELECT * FROM r WHERE k = 1",
    "SELECT * FROM student_marks s WHERE marks > (SELECT AVG(marks) FROM student_marks x "
    "WHERE x.class_name = s.class_name)",
])
def test_allowed(engine, sql):
    assert execute_readonly(engine, sql)["rows"]


@pytest.mark.parametrize("sql", [
    "DELETE FROM student_marks",
    "SELECT 1; DROP TABLE student_marks",
    "SELECT * FROM sqlite_master",
    "SELECT nope FROM student_marks",
    "SELECT s.nope FROM student_marks s",
    "SELECT load_extension('x')",
    "SELEC oops",
])
def test_rejected(engine, sql):
    with pytest.raises(QueryRejected):
        execute_readonly(engine, sql)


def test_row_limit(engine):
    assert len(execute_readonly(engine, "SELECT * FROM student_marks", max_rows=2)["rows"]) == 2
