function PictureCard({ image, phrase }) {
    return (
        <button className="picture-card">
            <img src={image} alt={phrase} />
            <span>{phrase}</span>
        </button>
    )
}

export default PictureCard