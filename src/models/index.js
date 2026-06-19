const mongoose = require('mongoose');

// ── EVENT ──────────────────────────────────────────────
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  date: { type: String, required: true },
  time: { type: String, default: '' },
  location: { type: String, required: true },
  icon: { type: String, default: '🎯' },
  category: { type: String, default: 'Other' },
  organizer: { type: String, default: '' },
  capacity: { type: Number, default: 100 },
  streaming: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  joinedMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  joinedCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

// ── POST (Feed) ────────────────────────────────────────
const postSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorName: { type: String, required: true },
  authorInit: { type: String, default: 'M' },
  isAdmin: { type: Boolean, default: false },
  type: { type: String, default: 'post' }, // post, announcement, poll
  content: { type: String, required: true },
  image: { type: String, default: '' },
  options: [{ type: String }],     // poll options
  votes: [{ type: Number }],        // poll vote counts
  votedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  likes: { type: Number, default: 0 },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: String,
    text: String,
    createdAt: { type: Date, default: Date.now },
  }],
  shares: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

// ── MESSAGE (Chat) ─────────────────────────────────────
const messageSchema = new mongoose.Schema({
  group: { type: String, required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  senderName: { type: String, required: true },
  message: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now },
});

// ── NOTIFICATION ───────────────────────────────────────
const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  body: { type: String, required: true },
  target: { type: String, default: 'all' },
  type: { type: String, default: 'announcement' },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

// ── VOLUNTEER TASK ─────────────────────────────────────
const volunteerSchema = new mongoose.Schema({
  task: { type: String, required: true },
  date: { type: String, required: true },
  location: { type: String, default: '' },
  icon: { type: String, default: '🙋' },
  slots: { type: Number, default: 10 },
  points: { type: Number, default: 25 },
  registered: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  registeredCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = {
  Event: mongoose.model('Event', eventSchema),
  Post: mongoose.model('Post', postSchema),
  Message: mongoose.model('Message', messageSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Volunteer: mongoose.model('Volunteer', volunteerSchema),
};
