import { useState } from 'react';

export default function GradeRow({ grade, isLecturer, onEdit, onDelete }) {
  // Each row remembers if it is being edited, and the new value
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(grade.gradeValue);

  async function handleSave() {
    try {
      await onEdit(grade._id, { gradeValue: Number(value) });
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

  return (
    <tr>
      <td>{grade.courseName}</td>
      <td>{grade.semester}</td>
      <td>{isLecturer ? grade.student?.name : grade.lecturer?.name}</td>
      <td>
        {editing ? (
          <input
            type="number"
            min="0"
            max={grade.maxGrade}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        ) : (
          grade.gradeValue
        )}{' '}
        / {grade.maxGrade}
      </td>
      {isLecturer && (
        <td>
          {editing ? (
            <button onClick={handleSave}>Save</button>
          ) : (
            <button onClick={() => setEditing(true)}>Edit</button>
          )}
          <button onClick={handleDelete}>Delete</button>
        </td>
      )}
    </tr>
  );
}