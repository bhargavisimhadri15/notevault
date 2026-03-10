import React, { useState, useEffect } from 'react';
import { Plus, Search, Menu, X, LogOut, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';
import NoteCard from '../components/NoteCard';
import NoteEditor from '../components/NoteEditor';
import Sidebar from '../components/Sidebar';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const {
    notes, loading, searchQuery, selectedIds, showArchived,
    fetchNotes, fetchStats, fetchTags,
    handleSearch, bulkDelete, setSelectedIds
  } = useNotes();

  const [editingNote, setEditingNote] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    fetchNotes();
    fetchStats();
    fetchTags();
  }, [fetchNotes, fetchStats, fetchTags]);

  const pinnedNotes = notes.filter(n => n.pinned);
  const unpinnedNotes = notes.filter(n => !n.pinned);

  const handleBulkDelete = () => {
    if (selectedIds.size > 0) {
      bulkDelete([...selectedIds]);
    }
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="header">
        <div className="header-left">
          <button className="icon-btn mobile-menu-btn" onClick={() => setSidebarOpen(p => !p)}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="logo">
            <svg viewBox="0 0 32 32" fill="none" className="logo-icon">
              <rect x="3" y="3" width="26" height="26" rx="6" fill="currentColor" opacity="0.15"/>
              <path d="M9 11h14M9 16h14M9 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="24" cy="21" r="5" fill="currentColor"/>
              <path d="M22 21l1.2 1.2 2.4-2.4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>NoteVault</span>
          </div>
        </div>

        <div className="search-bar">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={e => handleSearch(e.target.value)}
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => handleSearch('')}>
              <X size={14} />
            </button>
          )}
        </div>

        <div className="header-right">
          {selectedIds.size > 0 && (
            <div className="bulk-actions">
              <span>{selectedIds.size} selected</span>
              <button className="btn-danger-sm" onClick={handleBulkDelete}>
                <Trash2 size={14} /> Delete
              </button>
              <button className="btn-ghost-sm" onClick={() => setSelectedIds(new Set())}>
                <X size={14} />
              </button>
            </div>
          )}

          <button className="btn-new" onClick={() => setIsCreating(true)}>
            <Plus size={18} />
            <span>New Note</span>
          </button>

          <div className="user-menu-wrapper">
            <button
              className="user-avatar"
              onClick={() => setShowUserMenu(p => !p)}
            >
              {user?.name?.charAt(0)?.toUpperCase()}
            </button>
            {showUserMenu && (
              <div className="user-dropdown">
                <div className="user-info">
                  <strong>{user?.name}</strong>
                  <span>{user?.email}</span>
                </div>
                <hr />
                <button onClick={logout} className="dropdown-item danger">
                  <LogOut size={14} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="dashboard-body">
        <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Overlay for mobile sidebar */}
        {sidebarOpen && (
          <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Main Content */}
        <main className="notes-main">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner" />
              <span>Loading notes...</span>
            </div>
          ) : notes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg viewBox="0 0 80 80" fill="none">
                  <rect x="10" y="10" width="60" height="60" rx="12" fill="currentColor" opacity="0.08"/>
                  <path d="M25 30h30M25 40h30M25 50h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.4"/>
                  <circle cx="60" cy="55" r="12" fill="currentColor" opacity="0.15"/>
                  <path d="M56 55l2.5 2.5L64 51" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6"/>
                </svg>
              </div>
              <h3>{searchQuery ? 'No notes found' : showArchived ? 'No archived notes' : 'Create your first note'}</h3>
              <p>{searchQuery ? 'Try a different search term' : showArchived ? 'Archived notes will appear here' : 'Capture your thoughts, ideas, and more'}</p>
              {!searchQuery && !showArchived && (
                <button className="btn-primary" onClick={() => setIsCreating(true)}>
                  <Plus size={16} /> New Note
                </button>
              )}
            </div>
          ) : (
            <div className="notes-content">
              {/* Pinned section */}
              {pinnedNotes.length > 0 && (
                <section className="notes-section">
                  <h2 className="section-label">
                    Pinned
                  </h2>
                  <div className="notes-grid">
                    {pinnedNotes.map(note => (
                      <NoteCard
                        key={note._id}
                        note={note}
                        onClick={() => setEditingNote(note)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Other notes */}
              {unpinnedNotes.length > 0 && (
                <section className="notes-section">
                  {pinnedNotes.length > 0 && (
                    <h2 className="section-label">Others</h2>
                  )}
                  <div className="notes-grid">
                    {unpinnedNotes.map(note => (
                      <NoteCard
                        key={note._id}
                        note={note}
                        onClick={() => setEditingNote(note)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Note Editor Modal */}
      {(isCreating || editingNote) && (
        <NoteEditor
          note={editingNote}
          onClose={() => {
            setIsCreating(false);
            setEditingNote(null);
            fetchNotes();
          }}
        />
      )}

      {/* FAB for mobile */}
      <button className="fab" onClick={() => setIsCreating(true)}>
        <Plus size={24} />
      </button>
    </div>
  );
};

export default Dashboard;
