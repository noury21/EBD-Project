import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getStudents, getMyCourses, createGrade } from '../gradesApi';
import { COURSE_CODES, GRADE_TYPES, recentSemesters, courseLabel } from './campus/courses';

export default function AddGrade() {
  const [students, setStudents] = useState([]);
  // One piece of state per input
  const [student, setStudent] = useState('');
  // The courses this lecturer is assigned to: [{ courseName, group }]
  const [assignments, setAssignments] = useState(null);
  const [courseName, setCourseName] = useState('');
  const [semester, setSemester] = useState(recentSemesters()[0]);
  const [type, setType] = useState('Quiz');
  const [title, setTitle] = useState('');
  const [gradeValue, setGradeValue] = useState('');
  const [maxGrade, setMaxGrade] = useState(100);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Once, when the page opens: load the students for the dropdown
  useEffect(() => {
    getStudents()
      .then((data) => setStudents(data))
      .catch((err) => setError(err.message));
    getMyCourses()
      .then((data) => setAssignments(data))
      .catch((err) => setError(err.message));
  }, []);

  async function handleSubmit(e) {
    // Stop the browser from reloading the page
    e.preventDefault();
    setError('');

    try {
      // No lecturer and no _id: the back end adds them
      await createGrade({
        student,
        courseName,
        semester,
        type,
        title,
        gradeValue: Number(gradeValue),
        maxGrade: Number(maxGrade),
      });
      navigate('/grades'); // back to the grades
    } catch (err) {
      setError(err.message);
    }
  }

  // Each assigned course once, in code order (BINF 501 first) like the portal
  const myCourses = [...new Set((assignments ?? []).map((a) => a.courseName))]
    .sort((a, b) => (COURSE_CODES[a] ?? `~${a}`).localeCompare(COURSE_CODES[b] ?? `~${b}`));
  // "all groups" or "T1, T3": the groups of a course the lecturer teaches
  const groupsOf = (c) => {
    const groups = assignments.filter((a) => a.courseName === c).map((a) => a.group);
    return groups.includes('All') ? 'all groups' : groups.join(', ');
  };

  // One option per student
  const options = students.map((s) => (
    <option key={s._id} value={s._id}>
      {s.name} ({s.email})
    </option>
  ));

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>Add a grade</h1>
          <p className="subtitle">Record a quiz, assignment, project, lab test, midterm or final grade for a student.</p>
        </div>
      </div>

      <form className="card auth-form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="grade-student">Student</label>
          <select id="grade-student" value={student} onChange={(e) => setStudent(e.target.value)} required>
            <option value="">Choose a student</option>
            {options}
          </select>
        </div>

        <div className="field">
          <label htmlFor="grade-course">Course</label>
          <select id="grade-course" value={courseName} onChange={(e) => setCourseName(e.target.value)} required>
            <option value="">Choose a course</option>
            {myCourses.map((c) => (
              <option key={c} value={c}>
                {courseLabel(c, semester)} ({groupsOf(c)})
              </option>
            ))}
          </select>
          {assignments && myCourses.length === 0 && (
            <span className="hint">You are not assigned to any course yet, so you cannot add grades. Ask your team to assign them with npm run assign-course.</span>
          )}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="grade-type">Type</label>
            <select id="grade-type" value={type} onChange={(e) => setType(e.target.value)} required>
              {GRADE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div className="field">
            <label htmlFor="grade-title">Title (optional)</label>
            <input
              id="grade-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`${type} 1`}
              maxLength={60}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="grade-semester">Semester</label>
          <select id="grade-semester" value={semester} onChange={(e) => setSemester(e.target.value)} required>
            {recentSemesters().map((s, i) => <option key={s} value={s}>{s}{i === 0 ? ' (this semester)' : ''}</option>)}
          </select>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="grade-value">Grade</label>
            <input
              id="grade-value"
              type="number"
              min="0"
              value={gradeValue}
              onChange={(e) => setGradeValue(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="grade-max">Out of</label>
            <input
              id="grade-max"
              type="number"
              min="1"
              value={maxGrade}
              onChange={(e) => setMaxGrade(e.target.value)}
              required
            />
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn-primary">Add grade</button>
          <Link to="/grades" className="btn">Cancel</Link>
        </div>
      </form>
    </main>
  );
}
