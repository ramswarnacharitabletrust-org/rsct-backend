const nodemailer = require('nodemailer');

let transporter = null;
function getTransporter() {
  if (!transporter && process.env.EMAIL_USER) {
    const port = parseInt(process.env.EMAIL_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: port,
      secure: port === 465, // true for 465, false for 587
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      connectionTimeout: 20000,
      greetingTimeout: 20000,
      socketTimeout: 20000,
    });
  }
  return transporter;
}

exports.sendReceiptEmail = async (donation, email) => {
  const t = getTransporter();
  if (!t) return;
  await t.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: `Donation Receipt ${donation.slipNumber} - Ram Swarna Charitable Trust`,
    html: `
      <div style="max-width:600px;margin:0 auto;font-family:Arial">
        <div style="background:#0d1b3e;padding:24px;text-align:center;border-radius:12px 12px 0 0">
          <h2 style="color:#f5c518;margin:0">Ram Swarna Charitable Trust</h2>
          <p style="color:#c9922a;margin:4px 0 0">Official Donation Receipt</p>
        </div>
        <div style="background:#fff;padding:24px;border:1px solid #eee">
          <p>Dear ${donation.donorName},</p>
          <p>Thank you for your generous donation of <b>Rs. ${donation.amount.toLocaleString('en-IN')}</b>. 🙏</p>
          <table width="100%" cellpadding="8" style="border-collapse:collapse;margin:12px 0">
            <tr style="background:#f5f3ef"><td><b>Receipt No.</b></td><td>${donation.slipNumber}</td></tr>
            <tr><td><b>Purpose</b></td><td>${donation.purpose}</td></tr>
            <tr style="background:#f5f3ef"><td><b>Method</b></td><td>${donation.method}</td></tr>
            <tr><td><b>Date</b></td><td>${new Date(donation.createdAt).toLocaleString('en-IN')}</td></tr>
          </table>
          <p style="background:#fff8e6;padding:12px;border-left:4px solid #c9922a">
            Eligible for 50% tax deduction under <b>Section 80G</b>.
          </p>
        </div>
      </div>`,
  });
};

exports.sendResetCode = async (email, name, code) => {
  const t = getTransporter();
  if (!t) throw new Error('Email service not configured on server');
  await t.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Password Reset Code - Ram Swarna Charitable Trust',
    html: `
      <div style="max-width:600px;margin:0 auto;font-family:Arial">
        <div style="background:#0d1b3e;padding:24px;text-align:center;border-radius:12px 12px 0 0">
          <h2 style="color:#f5c518;margin:0">Ram Swarna Charitable Trust</h2>
          <p style="color:#c9922a;margin:4px 0 0">Password Reset</p>
        </div>
        <div style="background:#fff;padding:24px;border:1px solid #eee;text-align:center">
          <p>Dear ${name || 'Member'},</p>
          <p>Your password reset code is:</p>
          <div style="font-size:34px;font-weight:bold;letter-spacing:8px;color:#0d1b3e;background:#f5f3ef;padding:16px;border-radius:10px;margin:16px 0">${code}</div>
          <p style="color:#666">This code is valid for <b>15 minutes</b>.</p>
          <p style="color:#999;font-size:12px">If you did not request this, please ignore this email.</p>
        </div>
      </div>`,
  });
};
