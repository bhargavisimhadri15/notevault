const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const Note = require('../models/Note');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All routes require auth
router.use(protect);

// @route   GET /api/notes
// @desc    Get all notes (with search, filter, sort)
router.get('/', async (req, res) => {
  try {
    const {
      search,
      color,
      pinned,
      archived = 'false',
      sort = 'updatedAt',
      order = 'desc',
      page = 1,
      limit = 50,
      tags
    } = req.query;

    const parsedPage = Math.max(parseInt(page, 10) || 1, 1);
    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);

    // Build base query
    const baseFilter = { user: req.user._id };

    // Archived filter
    baseFilter.archived = archived === 'true';

    // Color filter
    if (color && color !== 'all') {
      baseFilter.color = color;
    }

    // Pinned filter
    if (pinned === 'true') {
      baseFilter.pinned = true;
    }

    // Tags filter
    if (tags) {
      const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
      if (tagList.length > 0) {
        baseFilter.tags = { $in: tagList };
      }
    }

    const hasSearch = Boolean(search && search.trim());
    const finalFilter = hasSearch
      ? { ...baseFilter, $text: { $search: search.trim() } }
      : baseFilter;

    let notesQuery;
    if (hasSearch) {
      notesQuery = Note.find(finalFilter, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } });
    } else {
      // Sort options
      const sortOptions = {};
      if (sort === 'pinned') {
        sortOptions.pinned = -1;
        sortOptions.updatedAt = -1;
      } else {
        sortOptions.pinned = -1;
        sortOptions[sort] = order === 'asc' ? 1 : -1;
      }
      notesQuery = Note.find(finalFilter).sort(sortOptions);
    }

    // Pagination
    const skip = (parsedPage - 1) * parsedLimit;
    const total = await Note.countDocuments(finalFilter);

    const notes = await notesQuery
      .skip(skip)
      .limit(parsedLimit)
      .lean();

    res.json({
      notes,
      pagination: {
        total,
        page: parsedPage,
        pages: Math.ceil(total / parsedLimit),
        limit: parsedLimit
      }
    });
  } catch (err) {
    console.error('Get notes error:', err);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// @route   POST /api/notes
// @desc    Create note
router.post('/', [
  body('title').optional().trim().isLength({ max: 200 }),
  body('content').optional().isLength({ max: 50000 }),
  body('color').optional().isIn(['default', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'brown']),
  body('pinned').optional().isBoolean(),
  body('tags').optional().isArray()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const { title, content, color, pinned, tags } = req.body;

    if (!title && !content) {
      return res.status(400).json({ error: 'Note must have a title or content' });
    }

    const note = await Note.create({
      user: req.user._id,
      title: title || '',
      content: content || '',
      color: color || 'default',
      pinned: pinned || false,
      tags: tags ? tags.slice(0, 10) : []
    });

    res.status(201).json({ note });
  } catch (err) {
    console.error('Create note error:', err);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// @route   GET /api/notes/meta/tags
// @desc    Get all unique tags for user
router.get('/meta/tags', async (req, res) => {
  try {
    const tags = await Note.distinct('tags', { user: req.user._id, archived: false });
    res.json({ tags: tags.filter(Boolean) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

// @route   GET /api/notes/meta/stats
// @desc    Get note stats
router.get('/meta/stats', async (req, res) => {
  try {
    const [total, pinned, archived] = await Promise.all([
      Note.countDocuments({ user: req.user._id, archived: false }),
      Note.countDocuments({ user: req.user._id, pinned: true, archived: false }),
      Note.countDocuments({ user: req.user._id, archived: true })
    ]);
    res.json({ stats: { total, pinned, archived } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// @route   GET /api/notes/:id
// @desc    Get single note
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID' });
    }

    const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ note });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch note' });
  }
});

// @route   PUT /api/notes/:id
// @desc    Update note
router.put('/:id', [
  body('title').optional().trim().isLength({ max: 200 }),
  body('content').optional().isLength({ max: 50000 }),
  body('color').optional().isIn(['default', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'brown']),
  body('pinned').optional().isBoolean(),
  body('archived').optional().isBoolean(),
  body('tags').optional().isArray()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID' });
    }

    const { title, content, color, pinned, archived, tags } = req.body;
    const updateFields = {};

    if (title !== undefined) updateFields.title = title;
    if (content !== undefined) updateFields.content = content;
    if (color !== undefined) updateFields.color = color;
    if (pinned !== undefined) updateFields.pinned = pinned;
    if (archived !== undefined) updateFields.archived = archived;
    if (tags !== undefined) updateFields.tags = tags.slice(0, 10);

    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    if (!note) return res.status(404).json({ error: 'Note not found' });

    res.json({ note });
  } catch (err) {
    console.error('Update note error:', err);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// @route   DELETE /api/notes/:id
// @desc    Delete note
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid note ID' });
    }

    const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ message: 'Note deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// @route   DELETE /api/notes
// @desc    Bulk delete notes
router.delete('/', async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ error: 'IDs array required' });
    }
    await Note.deleteMany({ _id: { $in: ids }, user: req.user._id });
    res.json({ message: `${ids.length} notes deleted` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete notes' });
  }
});

module.exports = router;
