import StudentName from '../StudentName'
import {useEffect,useState} from 'react'
import {useAuth} from '../../context/AuthContext'
import {readHistory, downloadHistory, watchHistory} from '../../services/activityService'
import './ActivityHistory.css'

const day = timestamp => {
  const d = new Date(timestamp)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const format = new Intl.DateTimeFormat('en-MY',{dateStyle:'medium',timeStyle:'medium'})
const blank = {student:'',category:'',date:'',status:''}

export default function ActivityHistory({students}) {
  const {account,syncStatus} = useAuth()
  const [rows,setRows] = useState([])
  const [filters,setFilters] = useState(blank)
  const [limit,setLimit] = useState(25)
  const [notice,setNotice] = useState('')
  const [revision,reload] = useState(0)
  useEffect(() => {
    let alive = true
    let version = 0
    function load() {
      const request = ++version
      readHistory(account.teacher.owner).then(data => {
        if (alive && version === request) setRows(data)
      }).catch(() => { if (alive) setNotice('Cannot read local history.') })
    }
    function refresh() {
      downloadHistory(account).then(() => { if (alive) setNotice('') })
        .catch(() => { if (alive) setNotice('Showing records saved on this device.') })
    }
    load()
    refresh()
    const unsubscribe = watchHistory(load)
    window.addEventListener('online',refresh)
    return () => {
      alive = false
      unsubscribe()
      window.removeEventListener('online',refresh)
    }
  },[account,revision])

  const names = new Map(students.map(s=>[String(s.id),s.name]))
  for (const row of rows) if (!names.has(row.studentId)) names.set(row.studentId,row.studentName)
  const categories = [...new Set(rows.map(row=>row.category))].sort()
  const visible = rows.filter(r =>
    (!filters.student || r.studentId===filters.student) &&
    (!filters.category || r.category===filters.category) &&
    (!filters.date || day(r.timestamp)===filters.date) &&
    (!filters.status || filters.status===r.syncStatus))
  const counts = new Map()
  for (const row of visible) counts.set(row.phrase,(counts.get(row.phrase)||0)+1)
  const top = [...counts].sort((a,b)=>b[1]-a[1]).slice(0,5)
  const emergencyRows = visible.filter((r) => r.category === 'Emergency');
  const latestEmergency = emergencyRows[0];
  const metrics = [
    ['Selections',visible.length], ['Different icons',new Set(visible.map(r=>r.iconId)).size],
    ['Sessions with taps',new Set(visible.map(r=>r.sessionId)).size],
    ['Pending sync',visible.filter(r=>r.syncStatus==='pending').length]
  ]
  function field(key) {
    return {value:filters[key],onChange:e=>{setFilters({...filters,[key]:e.target.value});setLimit(25)}}
  }
  return <section className="history">
    <header><h1>Activity history</h1>
      <button onClick={()=>{window.dispatchEvent(new Event('queue-changed'));reload(revision+1)}}>Sync now</button>
    </header>
    {(notice || (syncStatus && syncStatus !== 'Up to date')) &&
      <div role="status" className="sync-info">{notice || syncStatus}</div>}
          {latestEmergency && (
      <div role="alert" className="emergency-summary-banner">
        <strong>
          🚨 {emergencyRows.length} emergency alert{emergencyRows.length === 1 ? '' : 's'} recorded
        </strong>
        <span>
          Latest: <b>{latestEmergency.studentName}</b> · {format.format(new Date(latestEmergency.timestamp))}
        </span>
      </div>
    )}
    <div className="filter-row">
      <label>Student<select {...field('student')}><option value="">All students</option>
        {[...names].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <label>Date<input type="date" {...field('date')}/></label>
      <label>Category<select {...field('category')}><option value="">All categories</option>
        {categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Sync status<select {...field('status')}><option value="">All records</option>
        <option value="pending">Pending</option><option value="synced">Synced</option></select></label>
      <button onClick={()=>{setFilters(blank);setLimit(25)}}>Reset</button>
    </div>
    <div className="metrics">{metrics.map(([title,count])=><div key={title}>{title}<strong>{count}</strong></div>)}</div>
    {visible.length ? <>
      <article><h2>Most selected phrases</h2>
        {top.map(([phrase,n])=><div className="frequency" key={phrase}><span>{phrase}</span>
          <div><div style={{width:(100*n/top[0][1])+'%'}}/></div><b>{n}</b></div>)}</article>
      <article><h2>Recent selections</h2>
        <div className="log-scroll"><table><thead><tr><th>Date and time</th><th>Student</th>
          <th>Phrase</th><th>Category</th><th>Status</th></tr></thead>
                    <tbody>
            {visible.slice(0, limit).map((row) => (
              <tr
                key={row.activityId}
                className={row.category === 'Emergency' ? 'emergency-row' : undefined}
              >
                <td>{format.format(new Date(row.timestamp))}</td>
                <td><StudentName name={row.studentName} id={row.studentId} /></td>
                <td>{row.phrase}</td>
                <td>
                  {row.category === 'Emergency' ? (
                    <span className="emergency-badge">🚨 Emergency</span>
                  ) : (
                    row.category
                  )}
                </td>
                <td>
                  <span className={row.syncStatus}>
                    {row.syncStatus === 'pending' ? 'Pending' : 'Synced'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody></table></div>
        {visible.length>limit && <button onClick={()=>setLimit(limit+25)}>Show more</button>}</article>
    </> : <article><h2>{rows.length ? 'No matching selections' : 'No practice selections yet'}</h2>
      <p>{rows.length ? 'Reset your filters to see all activity.' : 'Open Students and select Start practice. Each picture tap will appear here.'}</p></article>}
  </section>
}
