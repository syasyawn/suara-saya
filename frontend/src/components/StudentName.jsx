import './StudentName.css'

export default function StudentName({ name, id, practice = false }) {
  const parts = name.trim().split(/\s+/)
  const initials = (parts.length > 1 ? [parts[0], parts.at(-1)] : parts)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase()
  const tone = Array.from(String(id)).reduce((sum,c) => sum + c.codePointAt(0), 0) % 5
  return <span className="student-identity">
    <span className="student-initials" data-tone={tone} aria-hidden="true">{initials}</span>
    <span>{practice && <small>Individual practice</small>}<bdi>{name}</bdi></span>
  </span>
}
