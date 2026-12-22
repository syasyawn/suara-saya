function PictureCard({ image, phrase, onClick, active }) {
    return (
        <button type="button" className={active ? "picture-card selected-picture" : "picture-card"} onClick={onClick}>
            <img src={image} alt="" />
            <span>{phrase}</span>
        </button>
    )
}

export default PictureCard