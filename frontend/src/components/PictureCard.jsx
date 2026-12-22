function PictureCard({ image, phrase, onClick }) {
    return (
        <button className="picture-card" onClick={onClick}>
            <img src={image} alt="" />
            <span>{phrase}</span>
        </button>
    )
}

export default PictureCard