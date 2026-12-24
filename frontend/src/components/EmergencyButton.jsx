import { useRef } from 'react'

const help = {id:'quick-help', category:'Emergency', phrase:'I need help'}

function EmergencyButton({ onSelect }) {
  const dialog = useRef(null)
  function askForHelp() {
    onSelect(help)
    dialog.current?.showModal?.()
  }
  return (
    <footer className="emergency-section">
      <button type="button" className="emergency-button" onClick={askForHelp}>
        🔔 I NEED HELP!
      </button>
      <dialog ref={dialog} className="emergency-dialog" aria-labelledby="help-title">
        <h2 id="help-title">I need help!</h2>
        <p>Show this screen to a teacher or a nearby adult.</p>
        <button type="button" onClick={() => dialog.current.close()}>Back to board</button>
      </dialog>
    </footer>
  )
}

export default EmergencyButton
