const { Event, Post, Message, Notification, Volunteer } = require('../models/index');
const User = require('../models/User');
const Donation = require('../models/Donation');

// ════ EVENTS ════
exports.getEvents = async (req, res) => {
  const events = await Event.find({ isActive: true }).sort({ createdAt: -1 });
  res.json({ success: true, events });
};
exports.createEvent = async (req, res) => {
  const e = await Event.create({ ...req.body, createdBy: req.user._id });
  await Notification.create({ title: `New Event: ${e.title}`, body: `${e.date} at ${e.location}`, type: 'event', sentBy: req.user._id });
  res.status(201).json({ success: true, event: e });
};
exports.joinEvent = async (req, res) => {
  const e = await Event.findById(req.params.id);
  if (!e) return res.status(404).json({ success: false, message: 'Event not found' });
  if (e.joinedMembers.includes(req.user._id)) return res.status(400).json({ success: false, message: 'Already registered' });
  e.joinedMembers.push(req.user._id); e.joinedCount++; await e.save();
  res.json({ success: true, joinedCount: e.joinedCount });
};

// ════ POSTS (Feed) ════
exports.getPosts = async (req, res) => {
  const posts = await Post.find().sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, posts });
};
exports.createPost = async (req, res) => {
  const name = req.user.name;
  const p = await Post.create({
    author: req.user._id, authorName: req.user.role === 'admin' ? 'Trust Admin' : name,
    authorInit: req.user.role === 'admin' ? 'A' : name.charAt(0).toUpperCase(),
    isAdmin: req.user.role === 'admin', type: req.body.type || 'post',
    content: req.body.content, options: req.body.options || [], votes: (req.body.options || []).map(() => 0),
  });
  res.status(201).json({ success: true, post: p });
};
exports.likePost = async (req, res) => {
  const p = await Post.findById(req.params.id);
  if (!p) return res.status(404).json({ success: false, message: 'Not found' });
  const i = p.likedBy.indexOf(req.user._id);
  if (i > -1) { p.likedBy.splice(i, 1); p.likes = Math.max(0, p.likes - 1); }
  else { p.likedBy.push(req.user._id); p.likes++; }
  await p.save();
  res.json({ success: true, likes: p.likes, liked: i === -1 });
};
exports.votePoll = async (req, res) => {
  const p = await Post.findById(req.params.id);
  if (!p || p.type !== 'poll') return res.status(404).json({ success: false, message: 'Poll not found' });
  if (p.votedBy.includes(req.user._id)) return res.status(400).json({ success: false, message: 'Already voted' });
  const idx = parseInt(req.body.optionIndex);
  p.votes[idx] = (p.votes[idx] || 0) + 1; p.votedBy.push(req.user._id);
  p.markModified('votes'); await p.save();
  res.json({ success: true, votes: p.votes });
};

// ════ CHAT ════
exports.getMessages = async (req, res) => {
  const msgs = await Message.find({ group: req.params.group }).sort({ createdAt: 1 }).limit(100);
  res.json({ success: true, messages: msgs });
};

// ════ VOLUNTEERS ════
exports.getVolunteerTasks = async (req, res) => {
  const tasks = await Volunteer.find({ isActive: true }).sort({ createdAt: -1 });
  res.json({ success: true, tasks });
};
exports.registerVolunteer = async (req, res) => {
  const t = await Volunteer.findById(req.params.id);
  if (!t) return res.status(404).json({ success: false, message: 'Task not found' });
  if (t.registered.includes(req.user._id)) return res.status(400).json({ success: false, message: 'Already registered' });
  t.registered.push(req.user._id); t.registeredCount++; await t.save();
  await User.findByIdAndUpdate(req.user._id, { $inc: { volunteerPoints: t.points } });
  res.json({ success: true, registeredCount: t.registeredCount, points: t.points });
};

// ════ ADMIN ════
exports.dashboard = async (req, res) => {
  const [members, don, events, posts, vols] = await Promise.all([
    User.countDocuments({ role: { $ne: 'admin' } }),
    Donation.aggregate([{ $match: { status: 'Received' } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Event.countDocuments({ isActive: true }),
    Post.countDocuments(),
    Volunteer.countDocuments({ isActive: true }),
  ]);
  const byPurpose = await Donation.aggregate([{ $match: { status: 'Received' } }, { $group: { _id: '$purpose', total: { $sum: '$amount' } } }]);
  res.json({
    success: true,
    stats: { members, totalFunds: don[0]?.total || 0, donors: don[0]?.count || 0, events, posts, volunteers: vols },
    byPurpose,
  });
};
exports.getMembers = async (req, res) => {
  const members = await User.find({ role: { $ne: 'admin' } }).sort({ createdAt: -1 }).limit(200).select('-password');
  res.json({ success: true, members });
};
exports.sendNotification = async (req, res) => {
  const n = await Notification.create({ ...req.body, sentBy: req.user._id });
  res.json({ success: true, notification: n, message: 'Notification sent!' });
};
exports.getNotifications = async (req, res) => {
  const notifs = await Notification.find().sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, notifications: notifs });
};
