import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import GradeRow from '../components/GradeRow';
import { getGrades, updateGrade, removeGrade } from '../gradesApi';

export default function Grades() {
  const user = JSON.parse(localStorage.getItem('user'));
  const isLecturer = user.role === 'lecturer';

  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semester, setSemester] = useState('all');
  const [course, setCourse] = useState('all');

  // Once, when the page opens: ask the API for my grades
  useEffect(() => {
    getGrades()
      .then((data) => setGrades(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function editGrade(id, changes) {
    const saved = await updateGrade(id, changes);
    // A new array: the same grades, with the edited one swapped in
    setGrades(grades.map((g) => (g._id === id ? saved : g)));
  }

  async function deleteGrade(id) {
    await removeGrade(id); // gone from MongoDB
    setGrades(grades.filter((g) => g._id !== id));
  }

  // The title, and the "Add a grade" button for lecturers
  const header = (
    <div className="page-header">
      <div>
        <h1>{isLecturer ? 'Students grades' : 'My grades'}</h1>
        <p className="subtitle">
          {isLecturer ? 'Grades you have given to your students.' : 'Your grades in every course.'}
        </p>
      </div>
      {isLecturer && <Link to="/grades/add" className="btn btn-primary">+ Add a grade</Link>}
    </div>
  );

  if (loading) return <main className="page page-wide">{header}<p className="loading">Loading grades…</p></main>;
  if (error) return <main className="page page-wide">{header}<p className="error">{error}</p></main>;
  if (grades.length === 0) {
    return (
      <main className="page page-wide">
        {header}
        <div className="empty">
          <strong>No grades yet</strong>
          {isLecturer ? 'Grades you add will show up here.' : 'Your grades will show up here once they are published.'}
        </div>
      </main>
    );
  }

  // The options for the two filters: each semester / course once
  const semesters = [...new Set(grades.map((g) => g.semester))];
  const courses = [...new Set(grades.map((g) => g.courseName))];

  // Keep only the grades that match both filters
  const shown = grades.filter(
    (g) =>
      (semester === 'all' || g.semester === semester) &&
      (course === 'all' || g.courseName === course)
  );

  // One row per grade
  const rows = shown.map((grade) => (
    <GradeRow
      key={grade._id}
      grade={grade}
      isLecturer={isLecturer}
      onEdit={editGrade}
      onDelete={deleteGrade}
    />
  ));

  return (
    <main className="page page-wide">
      {header}

      <div className="filters">
        <select value={semester} onChange={(e) => setSemester(e.target.value)} aria-label="Semester">
          <option value="all">All semesters</option>
          {semesters.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course">
          <option value="all">All courses</option>
          {courses.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {shown.length === 0 ? (
        <div className="empty">No grades match these filters.</div>
      ) : (
        <div className="table-wrap">
          <table className="grades">
            <thead>
              <tr>
                <th>Course</th>
                <th>Semester</th>
                <th>{isLecturer ? 'Student' : 'Lecturer'}</th>
                <th>Grade</th>
                {isLecturer && <th></th>}
              </tr>
            </thead>
            <tbody>{rows}</tbody>
          </table>
        </div>
      )}
    </main>
  );
}
