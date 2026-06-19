const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
  password: { type: String, select: false },
  area: { type: String, default: '' },
  region: { type: String, default: 'Central' },
  role: { type: String, enum: ['admin', 'member', 'volunteer'], default: 'member' },
  membershipType: {
    type: String,
    enum: ['General Member', 'Volunteer', 'Life Member', 'Donor Member', 'Trustee'],
    default: 'General Member',
  },
  memberId: { type: String, unique: true },
  approved: { type: Boolean, default: true },
  fcmToken: { type: String, default: '' },
  totalDonated: { type: Number, default: 0 },
  donationCount: { type: Number, default: 0 },
  volunteerPoints: { type: Number, default: 0 },
  joinedEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  isActive: { type: Boolean, default: true },
  // ── Password reset fields ──
  resetCode: { type: String, select: false },        // hashed 6-digit code
  resetCodeExpiry: { type: Date, select: false },     // valid for 15 min
  createdAt: { type: Date, default: Date.now },
});

// Auto-generate member ID + hash password
userSchema.pre('save', async function (next) {
  if (!this.memberId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('User').countDocuments();
    this.memberId = `RSCT-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

// Create a 6-digit reset code, store its hash, return the plain code (to email)
userSchema.methods.createResetCode = function () {
  const code = ('' + Math.floor(100000 + Math.random() * 900000)); // 6 digits
  this.resetCode = crypto.createHash('sha256').update(code).digest('hex');
  this.resetCodeExpiry = Date.now() + 15 * 60 * 1000; // 15 minutes
  return code;
};

// Verify a submitted code against the stored hash
userSchema.methods.verifyResetCode = function (code) {
  if (!this.resetCode || !this.resetCodeExpiry) return false;
  if (Date.now() > this.resetCodeExpiry) return false;
  const hashed = crypto.createHash('sha256').update(String(code)).digest('hex');
  return hashed === this.resetCode;
};

module.exports = mongoose.model('User', userSchema);
