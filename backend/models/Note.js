const mongoose = require('mongoose');

const NOTE_COLORS = [
  'default', 'red', 'orange', 'yellow', 'green',
  'teal', 'blue', 'purple', 'pink', 'brown'
];

const noteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    default: ''
  },
  content: {
    type: String,
    maxlength: [50000, 'Content cannot exceed 50000 characters'],
    default: ''
  },
  color: {
    type: String,
    enum: NOTE_COLORS,
    default: 'default'
  },
  pinned: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: 30
  }],
  archived: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Text index for search
noteSchema.index({ title: 'text', content: 'text', tags: 'text' });
noteSchema.index({ user: 1, pinned: -1, updatedAt: -1 });
noteSchema.index({ user: 1, archived: 1 });

module.exports = mongoose.model('Note', noteSchema);
module.exports.NOTE_COLORS = NOTE_COLORS;
