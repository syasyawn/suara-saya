function PictureCard({ image, phrase, onClick, active }) {
  return (
    <button
      type="button"
      className={active ? "picture-card selected-picture" : "picture-card"}
      onClick={onClick}
    >
      {/* Display the picture associated with the phrase */}
      <img src={image} alt="" />

      {/* Display the phrase below the picture */}
      <span>{phrase}</span>
    </button>
  );
}

export default PictureCard;
