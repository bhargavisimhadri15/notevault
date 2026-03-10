import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { notesAPI } from '../services/api';
import toast from 'react-hot-toast';

const NotesContext = createContext(null);

export const NotesProvider = ({ children }) => {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeColor, setActiveColor] = useState('all');
  const [showPinned, setShowPinned] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [stats, setStats] = useState({ total: 0, pinned: 0, archived: 0 });
  const [tags, setTags] = useState([]);
  const [activeTag, setActiveTag] = useState('');
  const searchTimeout = useRef(null);

  const fetchNotes = useCallback(async (params = {}) => {
    setLoading(true);
    try {
      const queryParams = {
        search: params.search !== undefined ? params.search : searchQuery,
        color: params.color !== undefined ? params.color : activeColor,
        pinned: params.pinned !== undefined ? params.pinned : showPinned,
        archived: params.archived !== undefined ? params.archived : showArchived,
        tags: params.tags !== undefined ? params.tags : activeTag
      };
      // Clean empty params
      Object.keys(queryParams).forEach(k => {
        if (!queryParams[k]) delete queryParams[k];
      });

      const { data } = await notesAPI.getAll(queryParams);
      setNotes(data.notes);
    } catch (err) {
      toast.error('Failed to load notes');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, activeColor, showPinned, showArchived, activeTag]);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await notesAPI.getStats();
      setStats(data.stats);
    } catch (err) {}
  }, []);

  const fetchTags = useCallback(async () => {
    try {
      const { data } = await notesAPI.getTags();
      setTags(data.tags);
    } catch (err) {}
  }, []);

  const createNote = useCallback(async (noteData) => {
    try {
      const { data } = await notesAPI.create(noteData);
      setNotes(prev => [data.note, ...prev]);
      fetchStats();
      fetchTags();
      toast.success('Note created');
      return data.note;
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create note');
      throw err;
    }
  }, [fetchStats, fetchTags]);

  const updateNote = useCallback(async (id, updates) => {
    try {
      const { data } = await notesAPI.update(id, updates);
      setNotes(prev => prev.map(n => n._id === id ? data.note : n));
      fetchStats();
      fetchTags();
      return data.note;
    } catch (err) {
      toast.error('Failed to update note');
      throw err;
    }
  }, [fetchStats, fetchTags]);

  const deleteNote = useCallback(async (id) => {
    try {
      await notesAPI.delete(id);
      setNotes(prev => prev.filter(n => n._id !== id));
      fetchStats();
      fetchTags();
      toast.success('Note deleted');
    } catch (err) {
      toast.error('Failed to delete note');
    }
  }, [fetchStats, fetchTags]);

  const bulkDelete = useCallback(async (ids) => {
    try {
      await notesAPI.bulkDelete(ids);
      setNotes(prev => prev.filter(n => !ids.includes(n._id)));
      setSelectedIds(new Set());
      fetchStats();
      fetchTags();
      toast.success(`${ids.length} notes deleted`);
    } catch (err) {
      toast.error('Failed to delete notes');
    }
  }, [fetchStats, fetchTags]);

  const togglePin = useCallback(async (note) => {
    return updateNote(note._id, { pinned: !note.pinned });
  }, [updateNote]);

  const toggleArchive = useCallback(async (note) => {
    await updateNote(note._id, { archived: !note.archived });
    setNotes(prev => prev.filter(n => n._id !== note._id));
    toast.success(note.archived ? 'Note restored' : 'Note archived');
  }, [updateNote]);

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      fetchNotes({ search: query });
    }, 300);
  }, [fetchNotes]);

  const toggleSelect = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback(() => {
    if (selectedIds.size === notes.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(notes.map(n => n._id)));
    }
  }, [notes, selectedIds.size]);

  return (
    <NotesContext.Provider value={{
      notes, loading, searchQuery, activeColor, showPinned, showArchived,
      selectedIds, stats, tags, activeTag,
      setActiveColor, setShowPinned, setShowArchived, setActiveTag,
      fetchNotes, fetchStats, fetchTags,
      createNote, updateNote, deleteNote, bulkDelete,
      togglePin, toggleArchive, handleSearch,
      toggleSelect, selectAll, setSelectedIds
    }}>
      {children}
    </NotesContext.Provider>
  );
};

export const useNotes = () => {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error('useNotes must be used within NotesProvider');
  return ctx;
};
