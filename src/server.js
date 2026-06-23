require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('../config/db');
const routes = require('./routes');
const User = require('./models/User');
const { Message, Event, Volunteer } = require('./models/index');

connectDB();

// Seed admin + starter data once DB is ready
const mongoose = require('mongoose');
mongoose.connection.once('open', async () => {
  try {
    if (!(await User.findOne({ role: 'admin' }))) {
      await User.create({
        name: process.env.ADMIN_NAME || 'Trust Admin',
        email: process.env.ADMIN_EMAIL,
        phone: process.env.ADMIN_PHONE || '9999999999',
        password: process.env.ADMIN_PASSWORD,
        role: 'admin',
        membershipType: 'Trustee',
      });
      console.log('✅ Admin account created');
    }
    if ((await Event.countDocuments()) === 0) {
      await Event.insertMany([
        { title: 'Free Medical Camp', date: '20 Jun 2026', time: '9:00 AM', location: 'City Hall Ground', desc: 'Free checkups & medicines.', icon: '🏥', category: 'Medical', organizer: 'Dr. Anil Sharma', capacity: 300, streaming: true },
        { title: 'Tree Plantation Drive', date: '25 Jun 2026', time: '7:00 AM', location: 'Riverside Park', desc: 'Planting 1000 trees.', icon: '🌳', category: 'Environment', organizer: 'Green Team', capacity: 200 },
        { title: 'Food Distribution', date: '1 Jul 2026', time: '11:00 AM', location: 'Sector 5', desc: 'Meals to 500+ families.', icon: '🍱', category: 'Food', organizer: 'Seva Team', capacity: 150 },
      ]);
      console.log('✅ Sample events seeded');
    }
    if ((await Volunteer.countDocuments()) === 0) {
      await Volunteer.insertMany([
        { task: 'Blood Donation Camp', date: '22 Jun 2026', location: 'Civil Hospital', icon: '🩸', slots: 5, points: 50 },
        { task: 'Food Distribution', date: '1 Jul 2026', location: 'Sector 5', icon: '🍱', slots: 20, points: 30 },
        { task: 'Medical Camp Helper', date: '20 Jun 2026', location: 'City Hall', icon: '🏥', slots: 15, points: 40 },
        { task: 'Tree Plantation', date: '25 Jun 2026', location: 'Riverside', icon: '🌳', slots: 50, points: 25 },
      ]);
      console.log('✅ Sample volunteer tasks seeded');
    }
  } catch (e) { console.log('Seed note:', e.message); }
});

const app = express();
app.set('trust proxy', 1); // behind Render proxy
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.FRONTEND_URL || '*' } });

// ── Real-time chat ──
const online = {};
io.on('connection', (socket) => {
  socket.on('join-group', ({ groupId, userId, userName }) => {
    socket.join(groupId);
    online[groupId] = online[groupId] || {};
    online[groupId][socket.id] = userName;
    io.to(groupId).emit('online-count', Object.keys(online[groupId]).length);
  });

  socket.on('send-message', async ({ groupId, senderId, senderName, message, isAdmin }) => {
    try {
      const saved = await Message.create({ group: groupId, sender: senderId || null, senderName, message, isAdmin: !!isAdmin });
      io.to(groupId).emit('receive-message', {
        _id: saved._id, group: groupId, senderName, senderId, message, isAdmin: !!isAdmin,
        time: new Date(saved.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: saved.createdAt,
      });
    } catch (e) { console.log('msg error', e.message); }
  });

  socket.on('typing', ({ groupId, userName }) => socket.to(groupId).emit('user-typing', { userName }));
  socket.on('stop-typing', ({ groupId }) => socket.to(groupId).emit('user-stop-typing'));

  socket.on('disconnect', () => {
    for (const g in online) { if (online[g][socket.id]) { delete online[g][socket.id]; io.to(g).emit('online-count', Object.keys(online[g]).length); } }
  });
});

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json({ limit: '5mb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use('/api', routes);

app.get('/', (req, res) => res.json({ success: true, message: 'Ram Swarna Charitable Trust API is running 🙏', version: '1.0.0' }));
app.use('*', (req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
