import { useState } from 'react';

// One grade. isLecturer: the lecturer who gave it, who can edit and delete it.
// showCourse: false when the row is already under its course's heading.
export default function GradeRow({ grade, isLecturer, showCourse = true, onEdit, onDelete }) {
  // Each row remembers if it is being edited, and the new value
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(grade.gradeValue);

  async function handleSave() {
    try {
      // Prevent saving an empty value (value is a number until the box is edited)
      if (String(value).trim() === '') {
        alert('Grade cannot be empty.');
        return;
      }

      // Convert and validate the number
      const newGrade = Number(value);
      if (!Number.isFinite(newGrade)) {
        alert('Please enter a valid number.');
        return;
      }

      await onEdit(grade._id, { gradeValue: newGrade });
      setEditing(false);
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDelete() {
    try {
      await onDelete(grade._id);
    } catch (err) {
      alert(err.message);
    }
  }

  // How full the little bar next to the grade is (0 to 100)
  const percent = Math.max(0, Math.min(100, (grade.gradeValue / grade.maxGrade) * 100));

  return (
    <tr>
      {showCourse && <td><strong>{grade.courseName}</strong></td>}
      <td>
        {grade.type ? <span className="badge">{grade.type}</span> : <span className="muted">Grade</span>}
        {grade.title && <> {grade.title}</>}
      </td>
      <td>{isLecturer ? grade.student?.name : grade.lecturer?.name}</td>
      <td>
        {editing ? (
          <span className="score">
            <input
              type="number"
              min="0"
              max={grade.maxGrade}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-label="New grade"
            />
            <span className="muted">/ {grade.maxGrade}</span>
          </span>
        ) : (
          <span className="score">
            <span className="score-value">
              {grade.gradeValue} <span className="muted">/ {grade.maxGrade}</span>
            </span>
            <span className="score-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
          </span>
        )}
      </td>
      {isLecturer && (
        <td>
          <div className="row-actions">
            {editing ? (
              <>
                <button className="btn-primary btn-sm" onClick={handleSave}>Save</button>
                <button className="btn-sm" onClick={() => { setValue(grade.gradeValue); setEditing(false); }}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="btn-sm" onClick={() => setEditing(true)}>Edit</button>
            )}
            <button className="btn-danger btn-sm" onClick={handleDelete}>Delete</button>
          </div>
        </td>
      )}
    </tr>
  );
}
