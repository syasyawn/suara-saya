export default function BackButton({ onClick, label = 'Back to categories' }) {
    return (
        <button
        type="button"
        className="back-button"
        aria-label={label}
        onClick={onClick}
        >
        ← Back
        </button>
    );
}