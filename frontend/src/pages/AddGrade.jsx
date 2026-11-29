import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStudents, createGrade } from '../gradesApi';

export default function AddGrade() {
  const [students, setStudents] = useState([]);
  // One piece of state per input
  const [student, setStudent] = useState('');
  const [courseName, setCourseName] = useState('');
  const [semester, setSemester] = useState('');
  const [gradeValue, setGradeValue] = useState('');
  const [maxGrade, setMaxGrade] = useState(100);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Once, when the page opens: load the students for the dropdown
  useEffect(() => {
    getStudents()
      .then((data) => setStudents(data))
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
        gradeValue: Number(gradeValue),
        maxGrade: Number(maxGrade),
      });
      navigate('/grades'); // back to the grades
    } catch (err) {
      setError(err.message);
    }
  }

  // One option per student
  const options = students.map((s) => (
    <option key={s._id} value={s._id}>
      {s.name} ({s.email})
    </option>
  ));

  return (
    <main className="page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Add a grade</h2>

        <label>Student</label>
        <select value={student} onChange={(e) => setStudent(e.target.value)} required>
          <option value="">Choose a student</option>
          {options}
        </select>

        <label>Course</label>
        <input value={courseName} onChange={(e) => setCourseName(e.target.value)} required />

        <label>Semester</label>
        <input
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          placeholder="Winter 2026"
          required
        />

        <label>Grade</label>
        <input
          type="number"
          min="0"
          value={gradeValue}
          onChange={(e) => setGradeValue(e.target.value)}
          required
        />

        <label>Out of</label>
        <input
          type="number"
          min="1"
          value={maxGrade}
          onChange={(e) => setMaxGrade(e.target.value)}
          required
        />

        <button type="submit">Add grade</button>
        {error && <p className="error">{error}</p>}
      </form>
    </main>
  );
}
