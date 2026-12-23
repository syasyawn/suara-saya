import {useState} from 'react'
import StudentName from '../StudentName'
import TeacherDialog from './TeacherDialog'
import './StudentManagement.css'

const suggestions = ['Hearing difficulty','Speech difficulty','Visual impairment','Motor difficulty','Learning difficulty']

function StudentForm({student,mode,save,close}) {
  const [name,setName] = useState(student.name || '')
  const [age,setAge] = useState(student.age ?? '')
  const [support,setSupport] = useState(student.support || '')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const removing = mode === 'Delete'
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const profile = removing ? student : {
        id:student.id, name:name.trim(),age:Number(age),support:support.trim(),revision:student.revision ?? 0
      }
      await save(profile,removing)
      close(true)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <TeacherDialog title={removing ? 'Delete '+student.name+'?' : mode+' student'}
    locked={busy} onClose={() => close(false)}>
    <form onSubmit={submit} className="student-editor">
      {removing ? <p>This permanently deletes their practice history, including pending taps.</p> : <>
        {mode === 'Restore' && <p>Check the name and enter the age. This profile will keep its original practice history.</p>}
        <label>Student name
          <input required maxLength={80} value={name} placeholder="Enter student name"
            data-focus={mode !== 'Restore' ? '' : undefined} onChange={e => setName(e.target.value)} />
        </label>
        <label>Age
          <input type="number" min="1" max="130" required value={age} placeholder="Enter student age"
            data-focus={mode === 'Restore' ? '' : undefined} onChange={e => setAge(e.target.value)} />
        </label>
        <label>Support needs (optional)
          <input list="support-options" maxLength={100} value={support} autoComplete="off"
            placeholder="e.g. Hearing difficulty" onChange={e => setSupport(e.target.value)} />
        </label>
        <datalist id="support-options">{suggestions.map(s => <option key={s} value={s}/>)}</datalist>
        <small>Choose a suggestion or type a short note for the teacher.</small>
      </>}
      {error && <div role="alert">{error}</div>}
      <div className="student-form-actions">
        <button type="button" className="student-cancel-btn" data-focus={removing ? '' : undefined}
          disabled={busy} onClick={() => close(false)}>Cancel</button>
        <button type="submit" className={removing ? 'confirm-delete' : 'student-add-btn'}
          disabled={busy || (!removing && !name.trim())}>
          {busy ? 'Saving…' : removing ? 'Delete student' : mode === 'Restore' ? 'Restore student' : 'Save Student'}
        </button>
      </div>
    </form>
  </TeacherDialog>
}

export default function StudentManagement({roster, save, refresh, onStart}) {
  const {students,missing,live} = roster
  const [search,setSearch] = useState('')
  const [sort,setSort] = useState('name')
  const [form,setForm] = useState(null)
  const byName = (a,b) => a.name.localeCompare(b.name, 'en', {sensitivity:'base'})
  const shown = students.filter(s => [s.name,s.support || ''].some(value =>
    value.toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => {
      if (sort === 'age') return a.age-b.age || byName(a,b)
      if (sort === 'support') {
        return Number(!a.support)-Number(!b.support) ||
          (a.support || '').localeCompare(b.support || '') || byName(a,b)
      }
      return sort === 'reverse' ? byName(b,a) : byName(a,b)
    })

  function close(saved) {
    if (saved) setSearch('')
    setForm(null)
  }
  return <section className="student-management">
    <div className="student-page-header">
      <div>
        <h1>Student Management</h1>
        <span className="roster-total">Total students <strong>{students.length}</strong></span>
      </div>
      <button className="student-add-btn" disabled={!live}
        onClick={() => setForm({mode:'Add',student:{id:crypto.randomUUID()}})}>+ Add Student</button>
    </div>
    {missing.length > 0 && <section className="missing-students">
      <strong>Found in Reports</strong>
      <p>These names have practice history but no active profile. Restore only current students.</p>
      {missing.map(s => <button key={s.id} disabled={!live}
        onClick={() => setForm({mode:'Restore',student:s})}>Restore {s.name}</button>)}
    </section>}
    <div className="roster-tools">
      <input type="search" className="student-search" aria-label="Search students"
        placeholder="Search by name or support needs" value={search} onChange={e => setSearch(e.target.value)} />
      <select aria-label="Sort students" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="name">Name A–Z</option>
        <option value="reverse">Name Z–A</option>
        <option value="age">Youngest first</option>
        <option value="support">Support needs</option>
      </select>
      <button type="button" onClick={refresh}>Refresh</button>
    </div>
    <div className="student-table-container">
      <table className="student-table">
        <thead><tr><th>Student name</th><th>Age</th><th>Support needs</th><th>Actions</th></tr></thead>
        <tbody>{shown.map(student => <tr key={student.id}>
          <td><StudentName name={student.name} id={student.id}/></td>
          <td>{student.age} {Number(student.age) === 1 ? 'year' : 'years'}</td>
          <td className="student-support">{student.support || '—'}</td>
          <td><div className="roster-actions">
            <button className="student-add-btn" onClick={() => onStart(student)}>Start practice</button>
            <button className="student-edit-btn" disabled={!live} onClick={() => setForm({mode:'Edit',student})}>Edit</button>
            <button className="student-delete-btn" disabled={!live} onClick={() => setForm({mode:'Delete',student})}>Delete</button>
          </div></td>
        </tr>)}
        {!shown.length && <tr><td colSpan={4}>{search ? 'No matches. Try another name or support need.' : 'No students to show.'}</td></tr>}
        </tbody>
      </table>
    </div>
    {form && <StudentForm {...form} save={save} close={close}/>}
  </section>
}
