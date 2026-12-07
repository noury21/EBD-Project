import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import GradeRow from '../components/GradeRow';
import { getGrades, updateGrade, removeGrade } from '../gradesApi';
import { COURSES, GRADE_TYPES, COURSEWORK_TYPES, COURSE_CODES, semesterOf, semesterRank, recentSemesters, courseLabel } from './campus/courses';

// Quizzes first, finals last; grades without a type at the end
const typeOrder = (g) => (g.type ? GRADE_TYPES.indexOf(g.type) : GRADE_TYPES.length);

// "12 / 15" for a list of grades, with the percentage
function total(grades) {
  const got = grades.reduce((sum, g) => sum + g.gradeValue, 0);
  const max = grades.reduce((sum, g) => sum + g.maxGrade, 0);
  return { got, max, percent: max ? Math.round((got / max) * 100) : 0 };
}

// courseworkOnly: the Course work page, which shows only quizzes, assignments, projects,
// lab tests and midterms (not finals)
export default function Grades({ courseworkOnly = false }) {
  const user = JSON.parse(localStorage.getItem('user'));
  // Lecturers give grades; students see theirs
  const isLecturer = user.role === 'lecturer';
  const thisSemester = semesterOf();

  const [allGrades, setGrades] = useState([]);
  const grades = courseworkOnly ? allGrades.filter((g) => COURSEWORK_TYPES.includes(g.type)) : allGrades;
  const types = courseworkOnly ? COURSEWORK_TYPES : GRADE_TYPES;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [semester, setSemester] = useState(''); // '' = the newest semester that has grades
  const [course, setCourse] = useState('all');
  const [type, setType] = useState('all');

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
    setGrades(allGrades.map((g) => (g._id === id ? saved : g)));
  }

  async function deleteGrade(id) {
    await removeGrade(id); // gone from MongoDB
    setGrades(allGrades.filter((g) => g._id !== id));
  }

  // The title, and the "Add a grade" button for lecturers
  const header = (
    <div className="page-header">
      <div>
        <h1>{courseworkOnly ? 'Course work' : isLecturer ? 'Students grades' : 'My grades'}</h1>
        <p className="subtitle">
          {courseworkOnly
            ? (isLecturer
              ? 'Quiz, assignment, project, lab test and midterm grades you gave.'
              : 'Your quiz, assignment, project, lab test and midterm grades in each course.')
            : (isLecturer
              ? 'Quiz, assignment, project, lab test, midterm and final grades you gave.'
              : 'Your quiz, assignment, project, lab test, midterm and final grades in each course.')}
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
          <strong>{courseworkOnly ? 'No course work grades yet' : 'No grades yet'}</strong>
          {isLecturer ? 'Grades you add will show up here.' : 'Your grades will show up here once they are published.'}
        </div>
      </main>
    );
  }

  // This semester, the three before it, and any older semester that has grades, newest first
  const withGrades = new Set(grades.map((g) => g.semester));
  // Summer is optional, so it only shows when it has grades
  const recent = recentSemesters(4).filter((s) => !s.startsWith('Summer') || withGrades.has(s) || s === thisSemester);
  const semesters = [...new Set([...recent, ...withGrades])].sort((a, b) => semesterRank(b) - semesterRank(a));
  const previous = semesters.filter((s) => s !== thisSemester);
  // Until a semester is picked: this semester if it has grades, otherwise the newest one that does
  const newest = semesters.find((s) => withGrades.has(s));
  const chosen = semester || (withGrades.has(thisSemester) ? thisSemester : newest);
  const inSemester = grades.filter((g) => g.semester === chosen);
  // In code order (BINF 501 first) like the portal; other courses after them by name
  // The 5-BI courses always, and any other course that has grades this semester
  const courses = [...new Set([...COURSES, ...inSemester.map((g) => g.courseName)])]
    .sort((a, b) => (COURSE_CODES[a] ?? `~${a}`).localeCompare(COURSE_CODES[b] ?? `~${b}`));

  // Keep only the grades that match the course and type filters
  const shown = inSemester
    .filter((g) => (course === 'all' || g.courseName === course) && (type === 'all' || g.type === type))
    .sort((a, b) => typeOrder(a) - typeOrder(b) || new Date(a.createdAt) - new Date(b.createdAt));

  // One button per semester; a semester without grades is shown but greyed
  const tab = (s) => (
    <button
      key={s}
      role="tab"
      aria-selected={s === chosen}
      className={`${s === chosen ? 'btn-primary ' : ''}btn-sm${withGrades.has(s) ? '' : ' no-grades'}`}
      onClick={() => pickSemester(s)}
    >
      {s}
    </button>
  );

  function pickSemester(name) {
    setSemester(name);
    setCourse('all');
  }

  const row = (grade, showCourse) => (
    <GradeRow
      key={grade._id}
      grade={grade}
      isLecturer={isLecturer}
      showCourse={showCourse}
      onEdit={editGrade}
      onDelete={deleteGrade}
    />
  );

  const head = (showCourse) => (
    <thead>
      <tr>
        {showCourse && <th>Course</th>}
        <th>Assessment</th>
        <th>{isLecturer ? 'Student' : 'Graded by'}</th>
        <th>Grade</th>
        {isLecturer && <th></th>}
      </tr>
    </thead>
  );

  return (
    <main className="page page-wide">
      {header}

      <div className="semester-picker">
        <div>
          <h2 className="semester-label">This semester</h2>
          <div className="semester-tabs" role="tablist" aria-label="This semester">{tab(thisSemester)}</div>
        </div>
        <div>
          <h2 className="semester-label">Previous semesters</h2>
          <div className="semester-tabs" role="tablist" aria-label="Previous semesters">{previous.map(tab)}</div>
        </div>
      </div>
      <p className="muted small">
        Showing <strong>{chosen}</strong>. Click a previous semester to see its grades.
      </p>

      <div className="filters">
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Course">
          <option value="all">All courses</option>
          {courses.map((c) => <option key={c} value={c}>{courseLabel(c, chosen)}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
          <option value="all">{courseworkOnly ? 'Quizzes, assignments, projects, labs and midterms' : 'Quizzes, assignments, projects, labs and exams'}</option>
          {types.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {shown.length === 0 && (
        <div className="empty">
          {inSemester.length === 0
            ? `No grades for ${chosen} yet.`
            : course !== 'all' && !inSemester.some((g) => g.courseName === course)
              ? `No grades for ${course} in ${chosen} yet.`
              : 'No grades match these filters.'}
        </div>
      )}

      {/* Lecturers: one table for the semester */}
      {isLecturer && shown.length > 0 && (
        <div className="table-wrap">
          <table className="grades">
            {head(true)}
            <tbody>{shown.map((g) => row(g, true))}</tbody>
          </table>
        </div>
      )}

      {/* Students: one card per course, with what they have so far */}
      {!isLecturer && courses.map((c) => {
        const mine = shown.filter((g) => g.courseName === c);
        if (mine.length === 0) return null;
        const sum = total(mine);
        return (
          <section key={c} className="card course-grades">
            <div className="course-grades-head">
              <h2 className="card-title">{c}</h2>
              <span className="muted">
                Marks so far <strong>{sum.got} / {sum.max}</strong> ({sum.percent}%)
              </span>
            </div>
            <div className="table-wrap">
              <table className="grades">
                {head(false)}
                <tbody>{mine.map((g) => row(g, false))}</tbody>
              </table>
            </div>
          </section>
        );
      })}
    </main>
  );
}
