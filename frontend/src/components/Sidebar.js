import React from 'react';
import { StickyNote, Pin, Archive, Tag, ChevronDown, ChevronRight } from 'lucide-react';
import { useNotes } from '../context/NotesContext';

const COLOR_LABELS = {
  all: { label: 'All Colors', hex: null },
  red: { label: 'Red', hex: '#ef4444' },
  orange: { label: 'Orange', hex: '#f97316' },
  yellow: { label: 'Yellow', hex: '#eab308' },
  green: { label: 'Green', hex: '#22c55e' },
  teal: { label: 'Teal', hex: '#14b8a6' },
  blue: { label: 'Blue', hex: '#3b82f6' },
  purple: { label: 'Purple', hex: '#a855f7' },
  pink: { label: 'Pink', hex: '#ec4899' },
  brown: { label: 'Brown', hex: '#92400e' }
};

const Sidebar = ({ mobileOpen, onClose }) => {
  const {
    stats, tags, activeColor, activeTag, showPinned, showArchived,
    setActiveColor, setActiveTag, setShowPinned, setShowArchived, fetchNotes
  } = useNotes();

  const [colorsExpanded, setColorsExpanded] = React.useState(true);
  const [tagsExpanded, setTagsExpanded] = React.useState(true);

  const handleColorFilter = (color) => {
    setActiveColor(color);
    setShowArchived(false);
    fetchNotes({ color, archived: false });
    onClose?.();
  };

  const handleTagFilter = (tag) => {
    setActiveTag(tag === activeTag ? '' : tag);
    fetchNotes({ tags: tag === activeTag ? '' : tag });
    onClose?.();
  };

  const handleArchiveToggle = () => {
    const next = !showArchived;
    setShowPinned(false);
    setShowArchived(next);
    fetchNotes({ archived: next, pinned: false });
    onClose?.();
  };

  const handlePinnedToggle = () => {
    const next = !showPinned;
    setShowArchived(false);
    setShowPinned(next);
    fetchNotes({ pinned: next, archived: false });
    onClose?.();
  };

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      <nav className="sidebar-nav">
        {/* Main filters */}
        <div className="nav-section">
          <button
            className={`nav-item ${!showArchived && !showPinned && activeColor === 'all' && !activeTag ? 'active' : ''}`}
            onClick={() => {
              setShowPinned(false);
              setActiveTag('');
              handleColorFilter('all');
            }}
          >
            <StickyNote size={16} />
            <span>All Notes</span>
            <span className="nav-badge">{stats.total}</span>
          </button>
          <button
            className={`nav-item ${showPinned && !showArchived ? 'active' : ''}`}
            onClick={handlePinnedToggle}
          >
            <Pin size={16} />
            <span>Pinned</span>
            <span className="nav-badge">{stats.pinned}</span>
          </button>
          <button
            className={`nav-item ${showArchived ? 'active' : ''}`}
            onClick={handleArchiveToggle}
          >
            <Archive size={16} />
            <span>Archived</span>
            <span className="nav-badge">{stats.archived}</span>
          </button>
        </div>

        {/* Color filters */}
        <div className="nav-section">
          <button
            className="nav-section-header"
            onClick={() => setColorsExpanded(p => !p)}
          >
            <span>Colors</span>
            {colorsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {colorsExpanded && (
            <div className="color-filters">
              {Object.entries(COLOR_LABELS).map(([name, { label, hex }]) => (
                <button
                  key={name}
                  className={`color-filter-item ${activeColor === name && !showArchived ? 'active' : ''}`}
                  onClick={() => handleColorFilter(name)}
                >
                  <span
                    className="color-dot-sm"
                    style={{ background: hex || 'linear-gradient(135deg, #334155, #1e293b)' }}
                  />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Tag filters */}
        {tags.length > 0 && (
          <div className="nav-section">
            <button
              className="nav-section-header"
              onClick={() => setTagsExpanded(p => !p)}
            >
              <span>Tags</span>
              {tagsExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {tagsExpanded && (
              <div className="tag-filters">
                {tags.map(tag => (
                  <button
                    key={tag}
                    className={`tag-filter-item ${activeTag === tag ? 'active' : ''}`}
                    onClick={() => handleTagFilter(tag)}
                  >
                    <Tag size={12} />
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </nav>
    </aside>
  );
};

export default Sidebar;
