import {prepareAudio} from '../../services/cacheService'

import { useState } from "react";
import "./CustomiseBoard.css";
import {
  categories as sharedCategories,
} from "../../data/communicationData";


const categoryColors = {
  food: "#fde9d4",
  feelings: "#f9dfea",
  daily: "#d5eaf9",
  activities: "#ddedd4",
  people: "#e4d8f5",
  express: "#fff1c8",
};

const categories = sharedCategories.map((category) => ({
  ...category,
  color: categoryColors[category.color],
}));

function CustomiseBoard({ icons, setIcons }) {
  const [selectedCategory, setSelectedCategory] =
    useState("Food & Drinks");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Food & Drinks");
  const [phrase, setPhrase] = useState("");
  const [image, setImage] = useState("");
  const [emoji, setEmoji] = useState("🖼️");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  const filteredIcons = icons.filter(
    (icon) => icon.category === selectedCategory
  );

  function openAddForm() {
    setEditingId(null);
    setName("");
    setCategory(selectedCategory);
    setPhrase("");
    setImage("");
    setEmoji("🖼️");
    setError("");
    setShowForm(true);
  }

  function openEditForm(icon) {
    setEditingId(icon.id);
    setName(icon.name);
    setCategory(icon.category);
    setPhrase(icon.phrase);
    setImage(icon.image);
    setEmoji(icon.emoji);
    setError("");
    setShowForm(true);
  }

  function handleImageUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please select a PNG, JPG or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setUploading(true);

    const reader = new FileReader();

    reader.onload = () => {
      setImage(reader.result);
      setUploading(false);
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
      setUploading(false);
    };

    reader.readAsDataURL(file);
  }

  function handleSave(event) {
    event.preventDefault();

    if (uploading) return;

    if (!name.trim() || !phrase.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (editingId === null && !image) {
      setError("Please upload a picture.");
      return;
    }

    const iconData = {
      name: name.trim(),
      category,
      phrase: phrase.trim(),
      image,
      emoji,
    };

    if (editingId !== null) {
      setIcons((previous) =>
        previous.map((icon) =>
          icon.id === editingId
            ? { ...icon, ...iconData }
            : icon
        )
      );
    } else {
      setIcons((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          ...iconData,
        },
      ]);
    }

    prepareAudio(iconData.phrase).catch(() => {})
    setSelectedCategory(category);
    setShowForm(false);
  }

  function handleDelete(id) {
    if (
      window.confirm(
        "Are you sure you want to delete this icon?"
      )
    ) {
      setIcons((previous) =>
        previous.filter((icon) => icon.id !== id)
      );
    }
  }

  return (
    <div className="customise-board">
      <div className="board-page-header">
        <div>
          <h1>Customise Board</h1>
          <p>Manage picture icons and associated phrases.</p>
        </div>

        <button
          className="board-add-btn"
          onClick={openAddForm}
        >
          + Add Icon
        </button>
      </div>

      <h3>Select Category</h3>

      <div className="board-category-grid">
        {categories.map((item) => (
          <button
            key={item.name}
            className={`board-category-card ${
              selectedCategory === item.name ? "selected" : ""
            }`}
            style={{ backgroundColor: item.color }}
            onClick={() => setSelectedCategory(item.name)}
            aria-pressed={selectedCategory === item.name}
          >
            <img
              src={item.image}
              alt=""
              className="board-category-image"
            />
            <strong>{item.name}</strong>
          </button>
        ))}
      </div>

      <div className="board-section-header">
        <h2>{selectedCategory}</h2>
        <p>{filteredIcons.length} icons</p>
      </div>

      <div className="board-icon-grid">
        {filteredIcons.map((icon) => (
          <div className="board-icon-card" key={icon.id}>
            {icon.image ? (
              <img
                src={icon.image}
                alt={icon.name}
                className="board-picture"
              />
            ) : (
              <span className="board-picture-emoji">
                {icon.emoji}
              </span>
            )}

            <h3>{icon.name}</h3>
            <p>{icon.phrase}</p>

            <div className="board-icon-actions">
              <button
                className="board-edit-btn"
                onClick={() => openEditForm(icon)}
              >
                Edit
              </button>

              <button
                className="board-delete-btn"
                onClick={() => handleDelete(icon.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}

        {filteredIcons.length === 0 && (
          <p>No icons in this category. Add a new icon.</p>
        )}
      </div>

      {showForm && (
        <div className="board-modal-overlay">
          <div
            className="board-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="board-form-title"
          >
            <h2 id="board-form-title">
              {editingId !== null
                ? "Edit Picture Icon"
                : "Add New Picture Icon"}
            </h2>

            <form onSubmit={handleSave}>
              <label htmlFor="icon-image">Picture</label>

              <div className="board-upload-area">
                {image ? (
                  <img
                    src={image}
                    alt="Picture preview"
                    className="board-image-preview"
                  />
                ) : (
                  <span className="board-picture-emoji">
                    {emoji}
                  </span>
                )}

                <input
                  id="icon-image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                />

                <small>PNG, JPG or WEBP (Maximum 5 MB)</small>
              </div>

              <label htmlFor="icon-name">Icon Name</label>

              <input
                id="icon-name"
                type="text"
                placeholder="Enter icon name"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                required
              />

              <label htmlFor="icon-category">Category</label>

              <select
                id="icon-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
              >
                {categories.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>

              <label htmlFor="icon-phrase">
                Associated Phrase
              </label>

              <textarea
                id="icon-phrase"
                placeholder="Example: I want water."
                maxLength={300} value={phrase}
                onChange={(event) =>
                  setPhrase(event.target.value)
                }
                rows="3"
                required
              />

              <small>
                This phrase will be spoken when a child
                selects the picture.
              </small>

              {error && (
                <p className="board-error" role="alert">
                  {error}
                </p>
              )}

              <div className="board-form-actions">
                <button
                  type="button"
                  className="board-cancel-btn"
                  onClick={() => setShowForm(false)}
                  disabled={uploading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="board-add-btn"
                  disabled={uploading}
                >
                  {uploading ? "Uploading..." : "Save Icon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomiseBoard;
