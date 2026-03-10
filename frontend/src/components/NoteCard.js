import React, { useState } from 'react';
import { Pin, Archive, Trash2, Check, Pencil, Eye } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNotes } from '../context/NotesContext';
import ConfirmDialog from './ConfirmDialog';

const COLOR_MAP = {
  default: { bg: '#1e293b', border: '#334155' },
  red: { bg: '#450a0a', border: '#991b1b' },
  orange: { bg: '#431407', border: '#9a3412' },
  yellow: { bg: '#422006', border: '#92400e' },
  green: { bg: '#052e16', border: '#166534' },
  teal: { bg: '#042f2e', border: '#0f766e' },
  blue: { bg: '#172554', border: '#1e40af' },
  purple: { bg: '#2e1065', border: '#6b21a8' },
  pink: { bg: '#500724', border: '#9d174d' },
  brown: { bg: '#292524', border: '#57534e' }
};

const NoteCard = ({ note, onClick }) => {
  const { togglePin, toggleArchive, deleteNote, toggleSelect, selectedIds } = useNotes();
  const colors = COLOR_MAP[note.color] || COLOR_MAP.default;
  const isSelected = selectedIds.has(note._id);
  const timeAgo = formatDistanceToNow(new Date(note.updatedAt), { addSuffix: true });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleAction = (e, action) => {
    e.stopPropagation();
    action();
  };

  const openNote = () => {
    if (onClick) onClick();
  };

  const confirmDelete = () => {
    setShowDeleteConfirm(false);
    deleteNote(note._id);
  };

  return (
    <>
      <div
        className={`note-card ${note.pinned ? 'pinned' : ''} ${isSelected ? 'selected' : ''}`}
        style={{ background: colors.bg, borderColor: colors.border }}
        onClick={openNote}
      >
        {/* Selection checkbox */}
        <div
          className="card-select"
          onClick={(e) => handleAction(e, () => toggleSelect(note._id))}
        >
          <div className={`checkbox ${isSelected ? 'checked' : ''}`}>
            {isSelected && <Check size={12} />}
          </div>
        </div>

        {/* Pin indicator */}
        {note.pinned && (
          <div className="pin-badge">
            <Pin size={10} fill="currentColor" />
          </div>
        )}

        {/* Content */}
        <div className="card-body">
          {note.title && (
            <h3 className="card-title">{note.title}</h3>
          )}
          {note.content && (
            <p className="card-content">{note.content}</p>
          )}
          {note.tags?.length > 0 && (
            <div className="card-tags">
              {note.tags.slice(0, 3).map((t) => (
                <span key={t} className="tag small">{t}</span>
              ))}
              {note.tags.length > 3 && (
                <span className="tag small muted">+{note.tags.length - 3}</span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="card-footer">
          <span className="card-time">{timeAgo}</span>
          <div className="card-actions">
            <button
              className="card-btn"
              onClick={(e) => handleAction(e, openNote)}
              title="Open"
            >
              <Eye size={12} />
            </button>
            <button
              className="card-btn"
              onClick={(e) => handleAction(e, openNote)}
              title="Edit"
            >
              <Pencil size={12} />
            </button>
            <button
              className={`card-btn ${note.pinned ? 'active' : ''}`}
              onClick={(e) => handleAction(e, () => togglePin(note))}
              title={note.pinned ? 'Unpin' : 'Pin'}
            >
              <Pin size={12} fill={note.pinned ? 'currentColor' : 'none'} />
            </button>
            <button
              className="card-btn"
              onClick={(e) => handleAction(e, () => toggleArchive(note))}
              title="Archive"
            >
              <Archive size={12} />
            </button>
            <button
              className="card-btn danger"
              onClick={(e) => handleAction(e, () => setShowDeleteConfirm(true))}
              title="Delete"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={showDeleteConfirm}
        title="Delete this note?"
        message="This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};

export default NoteCard;
