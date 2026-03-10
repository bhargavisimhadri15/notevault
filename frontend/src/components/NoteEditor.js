import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Pin, X, Palette, Tag, Archive, Trash2, Check } from 'lucide-react';
import { useNotes } from '../context/NotesContext';
import ConfirmDialog from './ConfirmDialog';

const COLOR_OPTIONS = [
  { name: 'default', label: 'Default', hex: '#1e293b' },
  { name: 'red', label: 'Red', hex: '#ef4444' },
  { name: 'orange', label: 'Orange', hex: '#f97316' },
  { name: 'yellow', label: 'Yellow', hex: '#eab308' },
  { name: 'green', label: 'Green', hex: '#22c55e' },
  { name: 'teal', label: 'Teal', hex: '#14b8a6' },
  { name: 'blue', label: 'Blue', hex: '#3b82f6' },
  { name: 'purple', label: 'Purple', hex: '#a855f7' },
  { name: 'pink', label: 'Pink', hex: '#ec4899' },
  { name: 'brown', label: 'Brown', hex: '#92400e' }
];

const NoteEditor = ({ note, onClose }) => {
  const { createNote, updateNote, deleteNote, toggleArchive } = useNotes();
  const isNew = !note?._id;

  const [title, setTitle] = useState(note?.title || '');
  const [content, setContent] = useState(note?.content || '');
  const [color, setColor] = useState(note?.color || 'default');
  const [pinned, setPinned] = useState(note?.pinned || false);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState(note?.tags || []);
  const [showColors, setShowColors] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const contentRef = useRef(null);
  const saveTimeout = useRef(null);

  useEffect(() => {
    if (contentRef.current && isNew) contentRef.current.focus();
  }, [isNew]);

  const handleSave = useCallback(async (silent = false) => {
    if (!title && !content) return;

    setSaving(true);
    try {
      const data = { title, content, color, pinned, tags };
      if (isNew) {
        await createNote(data);
        onClose();
      } else {
        await updateNote(note._id, data);
        if (!silent) onClose();
      }
      setDirty(false);
    } catch (err) {
      // errors are surfaced by context toasts
    } finally {
      setSaving(false);
    }
  }, [title, content, color, pinned, tags, isNew, createNote, onClose, updateNote, note]);

  // Auto-save for existing notes
  useEffect(() => {
    if (!isNew && dirty) {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => {
        handleSave(true);
      }, 1000);
    }
    return () => clearTimeout(saveTimeout.current);
  }, [isNew, dirty, handleSave]);

  const markDirty = () => setDirty(true);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t) && tags.length < 10) {
      setTags(p => [...p, t]);
      setTagInput('');
      markDirty();
    }
  };

  const removeTag = (tag) => {
    setTags(p => p.filter(t => t !== tag));
    markDirty();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addTag(); }
    if (e.key === 'Escape') onClose();
  };

  const colorOption = COLOR_OPTIONS.find(c => c.name === color);
  const accentColor = colorOption?.hex || '#3b82f6';
  const handleDelete = () => {
    if (!note?._id) return;
    deleteNote(note._id);
    setShowDeleteConfirm(false);
    onClose();
  };

  return (
    <>
      <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="note-editor" style={{ '--accent': accentColor }}>
          <div className="editor-header">
            <input
              className="editor-title"
              placeholder="Title"
              value={title}
              onChange={e => { setTitle(e.target.value); markDirty(); }}
              onKeyDown={e => e.key === 'Escape' && onClose()}
            />
            <div className="editor-actions">
              {saving && <span className="saving-indicator">Saving...</span>}
              <button
                className={`icon-btn ${pinned ? 'active' : ''}`}
                onClick={() => { setPinned(p => !p); markDirty(); }}
                title={pinned ? 'Unpin' : 'Pin'}
              >
                <Pin size={16} fill={pinned ? 'currentColor' : 'none'} />
              </button>
              <button
                className={`icon-btn ${showColors ? 'active' : ''}`}
                onClick={() => { setShowColors(p => !p); setShowTags(false); }}
                title="Color"
              >
                <Palette size={16} />
              </button>
              <button
                className={`icon-btn ${showTags ? 'active' : ''}`}
                onClick={() => { setShowTags(p => !p); setShowColors(false); }}
                title="Tags"
              >
                <Tag size={16} />
              </button>
              {!isNew && (
                <button
                  className="icon-btn"
                  onClick={() => { toggleArchive(note); onClose(); }}
                  title="Archive"
                >
                  <Archive size={16} />
                </button>
              )}
              {!isNew && (
                <button
                  className="icon-btn danger"
                  onClick={() => setShowDeleteConfirm(true)}
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              )}
              <button className="icon-btn" onClick={onClose} title="Close">
                <X size={18} />
              </button>
            </div>
          </div>

          {showColors && (
            <div className="color-picker">
              {COLOR_OPTIONS.map(opt => (
                <button
                  key={opt.name}
                  className={`color-dot ${color === opt.name ? 'selected' : ''}`}
                  style={{ background: opt.hex }}
                  onClick={() => { setColor(opt.name); setShowColors(false); markDirty(); }}
                  title={opt.label}
                >
                  {color === opt.name && <Check size={12} />}
                </button>
              ))}
            </div>
          )}

          {showTags && (
            <div className="tag-editor">
              <div className="tag-list">
                {tags.map(t => (
                  <span key={t} className="tag">
                    {t}
                    <button onClick={() => removeTag(t)}><X size={10} /></button>
                  </span>
                ))}
              </div>
              <div className="tag-input-row">
                <input
                  placeholder="Add tag..."
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  maxLength={30}
                />
                <button onClick={addTag}>Add</button>
              </div>
            </div>
          )}

          <div
            className="editor-color-stripe"
            style={{ background: color !== 'default' ? accentColor : 'transparent' }}
          />

          <textarea
            ref={contentRef}
            className="editor-content"
            placeholder="Start writing..."
            value={content}
            onChange={e => { setContent(e.target.value); markDirty(); }}
            onKeyDown={e => e.key === 'Escape' && onClose()}
          />

          {tags.length > 0 && (
            <div className="editor-footer-tags">
              {tags.map(t => <span key={t} className="tag small">{t}</span>)}
            </div>
          )}

          <div className="editor-footer">
            <span className="char-count">
              {content.length} chars
            </span>
            <div className="editor-footer-actions">
              <button className="btn-outline" onClick={onClose}>
                Close
              </button>
              <button className="btn-save" onClick={() => handleSave(false)} disabled={saving}>
                {isNew ? 'Create Note' : 'Update Note'}
              </button>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete this note?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};

export default NoteEditor;
