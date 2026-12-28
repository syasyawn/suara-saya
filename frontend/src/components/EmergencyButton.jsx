import { useRef } from "react";

const HELP_ITEM = {
  id: "quick-help",
  category: "Emergency",
  phrase: "I need help",
};

export default function EmergencyButton({ onSelect }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  // Select the emergency phrase and display the emergency dialog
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
        <div className="emergency-alert-badge">EMERGENCY ALERT</div>

        <div className="emergency-bell-wrap" aria-hidden="true">
          <span className="emergency-bell-ring" />
          <div className="emergency-dialog-icon">
            <span className="emergency-bell-emoji">🔔</span>
          </div>
        </div>

        <h2 id="help-title">I need help!</h2>

        <p id="help-instructions">
          Please show this screen to a teacher or a nearby adult.
        </p>

        <div className="emergency-dialog-actions">
          <button
            type="button"
            className="emergency-replay-button"
            onClick={() => onSelect(HELP_ITEM)}
          >
            🔊 Ring again
          </button>

          <button
            ref={closeButtonRef}
            type="button"
            className="emergency-close-button"
            onClick={() => dialogRef.current?.close?.()}
          >
            Close
          </button>
        </div>
      </dialog>
    </footer>
  );
}
