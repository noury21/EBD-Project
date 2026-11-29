import { useEffect, useState } from 'react';
import GradeRow from '../components/GradeRow';
import { getGrades, updateGrade, removeGrade } from '../gradesApi';

export default function Grades() {
  const user = JSON.parse(localStorage.getItem('user'));
  const isLecturer = ['lecturer', 'ta'].includes(user.role);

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

  if (loading) return <main className="page"><p>Loading...</p></main>;
  if (error) return <main className="page"><p className="error">{error}</p></main>;
  if (grades.length === 0) return <main className="page"><p>No grades yet.</p></main>;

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
      <h2>{isLecturer ? 'Students grades' : 'My grades'}</h2>

      <div className="filters">
        <select value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="all">All semesters</option>
          {semesters.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="all">All courses</option>
          {courses.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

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
    </main>
  );
}
