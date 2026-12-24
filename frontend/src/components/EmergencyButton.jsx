import { useRef } from 'react';

const HELP_ITEM = {
    id: 'quick-help',
    category: 'Emergency',
    phrase: 'I need help',
    };

    export default function EmergencyButton({ onSelect }) {
    const dialogRef = useRef(null);
    const closeButtonRef = useRef(null);

    function askForHelp() {
        onSelect(HELP_ITEM);
        dialogRef.current?.showModal?.();
        closeButtonRef.current?.focus();
    }

    return (
        <footer className="emergency-section">
        <button
            type="button"
            className="emergency-button"
            aria-label="Emergency: I need help"
            onClick={askForHelp}
        >
            🔔 I NEED HELP!
        </button>

        <dialog
            ref={dialogRef}
            className="emergency-dialog"
            aria-labelledby="help-title"
            aria-describedby="help-instructions"
            >
            <div className="emergency-dialog-icon" aria-hidden="true">🔔</div>
            <h2 id="help-title">I need help!</h2>
            <p id="help-instructions">Show this screen to a teacher or a nearby adult.</p>
            <button
                ref={closeButtonRef}
                type="button"
                onClick={() => dialogRef.current?.close?.()}
            >
                ← Back to board
            </button>
        </dialog>
    </footer>
    );
}