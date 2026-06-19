const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const auth = require('../controllers/authController');
const don = require('../controllers/donationController');
const data = require('../controllers/dataController');

// AUTH
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/admin-login', auth.adminLogin);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);
router.post('/auth/change-password', protect, auth.changePassword);
router.get('/auth/me', protect, auth.getMe);

// DONATIONS
router.post('/donations/create-order', don.createOrder);
router.post('/donations/verify', protect, don.verifyPayment);
router.get('/donations', protect, adminOnly, don.getDonations);
router.get('/donations/:id/receipt', don.downloadReceipt);

// EVENTS
router.get('/events', data.getEvents);
router.post('/events', protect, adminOnly, data.createEvent);
router.put('/events/:id/join', protect, data.joinEvent);

// FEED
router.get('/posts', data.getPosts);
router.post('/posts', protect, data.createPost);
router.put('/posts/:id/like', protect, data.likePost);
router.put('/posts/:id/vote', protect, data.votePoll);

// CHAT
router.get('/messages/:group', protect, data.getMessages);

// VOLUNTEERS
router.get('/volunteers', data.getVolunteerTasks);
router.put('/volunteers/:id/register', protect, data.registerVolunteer);

// ADMIN
router.get('/admin/dashboard', protect, adminOnly, data.dashboard);
router.get('/admin/members', protect, adminOnly, data.getMembers);
router.post('/admin/notify', protect, adminOnly, data.sendNotification);
router.get('/notifications', protect, data.getNotifications);

module.exports = router;
