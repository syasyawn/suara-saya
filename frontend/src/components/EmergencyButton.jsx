const help = {id:'quick-help',category:'Emergency',phrase:'I need help'}
function EmergencyButton({ onSelect }) {
    return (
        <footer className="emergency-section">
            <button className="emergency-button" onClick={() => onSelect(help)}>
                🔔 I NEED HELP!
            </button>
        </footer>
    )
}

export default EmergencyButton