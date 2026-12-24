import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import TeacherDialog from './TeacherDialog';
import { reconcile } from '../../services/activityService';
import { isCustom, prepareFriendly, speak } from '../../services/cacheService';
import { categories as sharedCategories } from '../../data/communicationData';
import './CustomiseBoard.css';

const categoryColors = {
  food: '#fde9d4',
  feelings: '#f9dfea',
  daily: '#d5eaf9',
  activities: '#ddedd4',
  people: '#e4d8f5',
  express: '#fff1c8',
};

const categories = sharedCategories.map((category) => ({
  ...category,
  color: categoryColors[category.color],
}));

function AutoSpeech({ icons, lastSaved }) {
  const { authFetch } = useAuth();
  const [notice, setNotice] = useState('');

  // Give the latest save priority. Retry older uncached phrases on reconnect
  // and when the teacher opens Customise Board again. Never block an icon tap.
  useEffect(() => {
    let stopped = false;
    let run = 0;

    async function prepare() {
      const ticket = ++run;
      const phrases = new Set(icons.map((icon) => icon.phrase).filter(isCustom));
      const latest = lastSaved?.phrase;

      if (phrases.delete(latest)) {
        setNotice('Preparing friendly audio…');
        const ready = await prepareFriendly(latest, authFetch);
        if (stopped || ticket !== run) return;
        setNotice(
          ready
            ? 'Friendly audio ready offline.'
            : 'Using device speech for now. Reopen Customise Board when connected to retry.'
        );
      } else {
        setNotice('');
      }

      for (const phrase of phrases) {
        if (stopped || ticket !== run || !navigator.onLine) break;
        await prepareFriendly(phrase, authFetch);
      }
    }

    prepare();
    window.addEventListener('online', prepare);
    return () => {
      stopped = true;
      window.removeEventListener('online', prepare);
    };
  }, [icons, lastSaved, authFetch]);

  return notice ? <p role="status">{notice}</p> : null;
}

function DeleteIcon({ icon, close, setIcons }) {
  const { account, authFetch } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    if (busy) return;
    if (!navigator.onLine) {
      setError('Reconnect before deleting this icon and its history.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await authFetch('/api/activities/icon', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iconId: String(icon.id) }),
        signal: AbortSignal.timeout(12000),
      });
      if (!result.ok) throw Error('Deletion unavailable');
      const { removed } = await result.json();
      if (!removed?.some((row) => row.kind === 'icon' && row.id === String(icon.id))) {
        throw Error('Deletion not confirmed');
      }
      await reconcile(account.teacher.owner, removed);
      setIcons((previous) => previous.filter((item) => item.id !== icon.id));
      close();
    } catch {
      setError('Could not confirm deletion. Reconnect and try again.');
      setBusy(false);
    }
  }

  return (
    <TeacherDialog title="Delete icon and phrase?" onClose={close} locked={busy}>
      <div className="student-editor">
        <p>
          Deleting <strong>“{icon.phrase}”</strong> permanently clears its history for all your students.
        </p>
        {error && <div role="alert">{error}</div>}
        <div className="student-form-actions">
          <button type="button" data-focus="" className="student-cancel-btn" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="confirm-delete" disabled={busy} onClick={remove}>
            {busy ? 'Deleting…' : 'Delete icon'}
          </button>
        </div>
      </div>
    </TeacherDialog>
  );
}

function CustomiseBoard({ icons, setIcons }) {
  const [deleting, setDeleting] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('Food & Drinks');

  const [lastSaved, setLastSaved] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Food & Drinks');
  const [phrase, setPhrase] = useState('');
  const [image, setImage] = useState('');
  const [emoji, setEmoji] = useState('🖼️');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const filteredIcons = icons.filter((icon) => icon.category === selectedCategory);

  function openAddForm() {
    setEditingId(null);
    setName('');
    setCategory(selectedCategory);
    setPhrase('');
    setImage('');
    setEmoji('🖼️');
    setError('');
    setShowForm(true);
  }

  function openEditForm(icon) {
    setEditingId(icon.id);
    setName(icon.name);
    setCategory(icon.category);
    setPhrase(icon.phrase);
    setImage(icon.image);
    setEmoji(icon.emoji || '🖼️');
    setError('');
    setShowForm(true);
  }

  function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPG or WEBP image.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5 MB.');
      event.target.value = '';
      return;
    }

    setError('');
    setUploading(true);

    const reader = new FileReader();
    reader.onload = () => {
      setImage(reader.result);
      setUploading(false);
    };
    reader.onerror = () => {
      setError('Unable to read the selected image.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }

  function handleSave(event) {
    event.preventDefault();
    if (uploading) return;

    if (!name.trim() || !phrase.trim()) {
      setError('Please complete all required fields.');
      return;
    }

    if (editingId === null && !image) {
      setError('Please upload a picture.');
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
        previous.map((icon) => (icon.id === editingId ? { ...icon, ...iconData } : icon))
      );
    } else {
      setIcons((previous) => [...previous, { id: crypto.randomUUID(), ...iconData }]);
    }

    setLastSaved({ phrase: iconData.phrase });
    setSelectedCategory(category);
    setShowForm(false);
  }

  return (
    <div className="customise-board">
      <div className="board-page-header">
        <div>
          <h1>Customise Board</h1>
          <p>Manage picture icons and associated phrases.</p>
        </div>

        <button type="button" className="board-add-btn" onClick={openAddForm}>
          + Add Icon
        </button>
      </div>

      <AutoSpeech icons={icons} lastSaved={lastSaved} />
      {deleting && <DeleteIcon icon={deleting} close={() => setDeleting(null)} setIcons={setIcons} />}
      <h3>Select Category</h3>

      <div className="board-category-grid">
        {categories.map((item) => (
          <button
            type="button"
            key={item.name}
            className={`board-category-card ${selectedCategory === item.name ? 'selected' : ''}`}
            style={{ backgroundColor: item.color }}
            onClick={() => setSelectedCategory(item.name)}
            aria-pressed={selectedCategory === item.name}
          >
            <img src={item.image} alt="" className="board-category-image" />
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
              <img src={icon.image} alt={icon.name} className="board-picture" />
            ) : (
              <span className="board-picture-emoji">{icon.emoji || '🖼️'}</span>
            )}

            <h3>{icon.name}</h3>
            <p>{icon.phrase}</p>

            <div className="board-icon-actions">
              <button type="button" className="board-edit-btn" onClick={() => openEditForm(icon)}>
                Edit
              </button>
              <button type="button" className="board-delete-btn" onClick={() => setDeleting(icon)}>
                Delete
              </button>
            </div>
          </div>
        ))}

        {filteredIcons.length === 0 && <p>No icons in this category. Add a new icon.</p>}
      </div>

      {showForm && (
        <div
          className="board-modal-overlay"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !uploading) setShowForm(false);
          }}
        >
          <div
            className="board-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="board-form-title"
          >
            <h2 id="board-form-title">
              {editingId !== null ? 'Edit Picture Icon' : 'Add New Picture Icon'}
            </h2>

            <form onSubmit={handleSave}>
              <label htmlFor="icon-image">Picture</label>

              <div className="board-upload-area">
                {image ? (
                  <img src={image} alt="Picture preview" className="board-image-preview" />
                ) : (
                  <span className="board-picture-emoji">{emoji}</span>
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
                onChange={(event) => setName(event.target.value)}
                required
              />

              <label htmlFor="icon-category">Category</label>

              <select
                id="icon-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {categories.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>

              <label htmlFor="icon-phrase">Associated Phrase</label>

              <textarea
                id="icon-phrase"
                placeholder="Example: I want water."
                maxLength={300}
                value={phrase}
                onChange={(event) => setPhrase(event.target.value)}
                rows="3"
                required
              />

              <small>This phrase will be spoken when a child selects the picture.</small>

              <button
                type="button"
                className="board-edit-btn"
                disabled={!phrase.trim()}
                onClick={() =>
                  speak(phrase.trim(), () =>
                    setError('Audio preview unavailable on this device.')
                  )
                }
              >
                🔊 Preview phrase
              </button>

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
                <button type="submit" className="board-add-btn" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Save Icon'}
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