
import { useState } from "react";
import "./StudentManagement.css";

function StudentManagement({ students, setStudents, onStart }) {

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");


  const filteredStudents = students.filter((student) =>
    student.name.toLowerCase().includes(search.toLowerCase())
  );

  function openAddForm() {
    setEditingId(null);
    setName("");
    setAge("");
    setShowForm(true);
  }

  function openEditForm(student) {
    setEditingId(student.id);
    setName(student.name);
    setAge(student.age);
    setShowForm(true);
  }

  function handleSave(event) {
    event.preventDefault();

    if (!name.trim() || Number(age) < 1) {
      return;
    }

    if (editingId !== null) {
      setStudents((previous) =>
        previous.map((student) =>
          student.id === editingId
            ? { ...student, name: name.trim(), age: Number(age) }
            : student
        )
      );
    } else {
      setStudents((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          age: Number(age),
        },
      ]);
    }

    setShowForm(false);
  }

  function handleDelete(id) {
    if (window.confirm("Are you sure you want to delete this student?")) {
      setStudents((previous) =>
        previous.filter((student) => student.id !== id)
      );
    }
  }

  return (
    <div className="student-management">
      <div className="student-page-header">
        <div>
          <h1>Student Management</h1>
          <p>Choose a student to record individual practice. Signing back in ends the session.</p>
        </div>

        <button
          className="student-add-btn"
          onClick={openAddForm}
        >
          + Add Student
        </button>
      </div>

      <input
        className="student-search"
        type="search"
        placeholder="Search students..."
        aria-label="Search students"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className="student-table-container">
        <table className="student-table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Age</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id}>
                <td>👤 {student.name}</td>
                <td>{student.age} years old</td>
                <td>
                  <button
                    className="student-add-btn" onClick={() => onStart(student)}>Start practice</button>
                  <button
                    className="student-edit-btn"
                    onClick={() => openEditForm(student)}
                  >
                    Edit
                  </button>

                  <button
                    className="student-delete-btn"
                    onClick={() => handleDelete(student.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td colSpan="3">No students found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p>Total students: {students.length}</p>

      {showForm && (
        <div className="student-modal-overlay">
          <div
            className="student-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-form-title"
          >
            <h2 id="student-form-title">
              {editingId !== null
                ? "Edit Student"
                : "Add New Student"}
            </h2>

            <form onSubmit={handleSave}>
              <label htmlFor="student-name">
                Student Name
              </label>
              <input
                id="student-name"
                type="text"
                maxLength={80} placeholder="Enter student name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoFocus
              />

              <label htmlFor="student-age">Age</label>
              <input
                id="student-age"
                type="number"
                min="1"
                placeholder="Enter student age"
                value={age}
                onChange={(event) => setAge(event.target.value)}
                required
              />

              <div className="student-form-actions">
                <button
                  type="button"
                  className="student-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="student-add-btn"
                >
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentManagement;
