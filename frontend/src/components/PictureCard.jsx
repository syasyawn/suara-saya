export default function PictureCard({ image, phrase, emoji, onClick, active }) {
    return (
        <button
        type="button"
        className={active ? 'picture-card selected-picture' : 'picture-card'}
        aria-label={phrase}
        aria-pressed={active}
        onClick={onClick}
        >
        {image ? (
            <img src={image} alt="" />
        ) : (
            <span className="picture-card-emoji" aria-hidden="true">
            {emoji || '🖼️'}
            </span>
        )}
        <span>{phrase}</span>
        </button>
    );
}