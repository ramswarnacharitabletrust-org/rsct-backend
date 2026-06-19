const Razorpay = require('razorpay');
const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const Donation = require('../models/Donation');
const User = require('../models/User');
const { sendReceiptEmail } = require('../utils/email');

const rzp = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// 1. Create Razorpay order
exports.createOrder = async (req, res) => {
  try {
    const { amount, donorName, donorPhone, purpose, campaign } = req.body;
    if (!amount || !donorName) return res.status(400).json({ success: false, message: 'Amount and name required' });

    const order = await rzp.orders.create({
      amount: Math.round(parseInt(amount) * 100), // paise
      currency: 'INR',
      receipt: `rsct_${Date.now()}`,
      notes: { donorName, donorPhone: donorPhone || '', purpose: purpose || 'General Fund', campaign: campaign || '' },
    });

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 2. Verify payment signature & save donation
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature,
            donorName, donorPhone, donorEmail, amount, purpose, campaign } = req.body;

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expected !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    const donation = await Donation.create({
      donor: req.user?._id || null,
      donorName, donorPhone, donorEmail,
      amount: parseInt(amount),
      purpose: purpose || 'General Fund',
      campaign: campaign || '',
      method: 'Razorpay',
      status: 'Received',
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { totalDonated: parseInt(amount), donationCount: 1 },
      });
    }

    if (donorEmail) {
      sendReceiptEmail(donation, donorEmail).catch(() => {});
    }

    res.json({ success: true, message: 'Donation successful! 🙏', donation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 3. List donations (admin)
exports.getDonations = async (req, res) => {
  try {
    const donations = await Donation.find({ status: 'Received' }).sort({ createdAt: -1 }).limit(200);
    const totalAgg = await Donation.aggregate([
      { $match: { status: 'Received' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);
    const byPurpose = await Donation.aggregate([
      { $match: { status: 'Received' } },
      { $group: { _id: '$purpose', total: { $sum: '$amount' } } },
    ]);
    res.json({
      success: true,
      total: totalAgg[0]?.total || 0,
      count: totalAgg[0]?.count || 0,
      byPurpose,
      donations,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 4. Download PDF receipt
exports.downloadReceipt = async (req, res) => {
  try {
    const d = await Donation.findById(req.params.id);
    if (!d) return res.status(404).json({ success: false, message: 'Not found' });

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${d.slipNumber}.pdf`);
    doc.pipe(res);

    doc.rect(0, 0, 612, 110).fill('#0d1b3e');
    doc.fillColor('#f5c518').fontSize(20).font('Helvetica-Bold')
      .text('RAM SWARNA CHARITABLE TRUST', 50, 30, { align: 'center' });
    doc.fillColor('#c9922a').fontSize(11)
      .text('OFFICIAL DONATION RECEIPT (80G)', 50, 58, { align: 'center' });
    doc.fillColor('#e8b84b').fontSize(9)
      .text('Sewa - Samarpan - Sangam', 50, 76, { align: 'center' });

    doc.fillColor('#0d1b3e').fontSize(13).font('Helvetica-Bold')
      .text(`Receipt: ${d.slipNumber}`, 50, 135);
    doc.font('Helvetica').fontSize(11);

    const rows = [
      ['Donor', d.donorName],
      ['Phone', d.donorPhone || '-'],
      ['Amount', `Rs. ${d.amount.toLocaleString('en-IN')}`],
      ['Purpose', d.purpose],
      ['Campaign', d.campaign || '-'],
      ['Method', d.method],
      ['Payment ID', d.razorpayPaymentId || '-'],
      ['Date', new Date(d.createdAt).toLocaleString('en-IN')],
    ];
    let y = 170;
    rows.forEach(([k, v]) => {
      doc.fillColor('#666').text(`${k}:`, 60, y);
      doc.fillColor('#0d1b3e').font('Helvetica-Bold').text(String(v), 220, y);
      doc.font('Helvetica');
      doc.moveTo(50, y + 17).lineTo(560, y + 17).strokeColor('#ddd').stroke();
      y += 28;
    });

    doc.rect(50, y + 10, 510, 44).fillAndStroke('#fff8e6', '#c9922a');
    doc.fillColor('#0d1b3e').fontSize(10).font('Helvetica-Bold')
      .text('This receipt is valid for 50% tax exemption under Section 80G of the Income Tax Act, 1961.',
        60, y + 22, { width: 490 });

    doc.end();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
