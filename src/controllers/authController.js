const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const { sendResetCode } = require('../utils/email');

// ── REGISTER (name, phone, email, password) ──
exports.register = async (req, res) => {
  try {
    const { name, phone, email, password, area, membershipType, fcmToken } = req.body;
    if (!name || !phone || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, phone, email and password are all required' });
    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });

    const exists = await User.findOne({ $or: [{ phone }, { email: email.toLowerCase() }] });
    if (exists)
      return res.status(400).json({ success: false, message: 'An account with this phone or email already exists. Please login.' });

    const user = await User.create({
      name, phone, email: email.toLowerCase(), password,
      area: area || '', membershipType: membershipType || 'General Member', fcmToken: fcmToken || '',
    });
    const token = signToken(user._id);
    res.status(201).json({ success: true, message: `Welcome, ${name}! 🙏`, token, user: clean(user) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── LOGIN (email + password) — works for members AND admin ──
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !user.password || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = signToken(user._id);
    res.json({ success: true, message: `Welcome back, ${user.name}! 🙏`, token, user: clean(user) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Kept for backward-compatibility (admin login uses same logic as login)
exports.adminLogin = exports.login;

// ── FORGOT PASSWORD: step 1 — request a reset code by email ──
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+resetCode +resetCodeExpiry');
    // Always respond success (don't reveal whether email exists)
    if (!user) return res.json({ success: true, message: 'If that email is registered, a reset code has been sent.' });

    const code = user.createResetCode();
    await user.save({ validateBeforeSave: false });

    try {
      await sendResetCode(user.email, user.name, code);
    } catch (e) {
      return res.status(500).json({ success: false, message: 'Could not send email. Server email may not be configured. (' + e.message + ')' });
    }
    res.json({ success: true, message: 'Reset code sent to your email. Valid for 15 minutes.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── FORGOT PASSWORD: step 2 — verify code + set new password ──
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword)
      return res.status(400).json({ success: false, message: 'Email, code and new password required' });
    if (newPassword.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+resetCode +resetCodeExpiry +password');
    if (!user) return res.status(400).json({ success: false, message: 'Invalid request' });

    if (!user.verifyResetCode(code))
      return res.status(400).json({ success: false, message: 'Invalid or expired code' });

    user.password = newPassword;       // hashed by pre-save hook
    user.resetCode = undefined;
    user.resetCodeExpiry = undefined;
    await user.save();

    const token = signToken(user._id);
    res.json({ success: true, message: 'Password reset successful! 🙏', token, user: clean(user) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── CHANGE PASSWORD (logged in, knows current password) ──
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ success: false, message: 'Both passwords required' });
    if (newPassword.length < 6)
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });

    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(currentPassword)))
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully 🙏' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET MY PROFILE ──
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json({ success: true, user: clean(user) });
};

function clean(u) {
  return {
    id: u._id, name: u.name, phone: u.phone, email: u.email,
    role: u.role, membershipType: u.membershipType, memberId: u.memberId,
    area: u.area, totalDonated: u.totalDonated, volunteerPoints: u.volunteerPoints,
  };
}
