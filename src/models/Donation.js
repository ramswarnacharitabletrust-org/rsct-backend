const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema({
  slipNumber: { type: String, unique: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  donorName: { type: String, required: true },
  donorPhone: { type: String, default: '' },
  donorEmail: { type: String, default: '' },
  amount: { type: Number, required: true, min: 1 },
  purpose: { type: String, default: 'General Fund' },
  campaign: { type: String, default: '' },
  method: { type: String, default: 'Razorpay' },
  status: { type: String, enum: ['Pending', 'Received', 'Failed'], default: 'Pending' },
  razorpayOrderId: { type: String, default: '' },
  razorpayPaymentId: { type: String, default: '' },
  receiptSent: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

donationSchema.pre('save', async function (next) {
  if (!this.slipNumber) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Donation').countDocuments();
    this.slipNumber = `RSCT-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Donation', donationSchema);
