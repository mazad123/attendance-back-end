const crypto = require('crypto');
const nodemailer = require('nodemailer');
const cache = require('memory-cache');

// Generate a 6-digit OTP
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail', // or your email provider
  auth: {
    user: process.env.SMTP_USERNAME,
    pass: process.env.SMTP_PASSWORD,
  },
});

// Send OTP via email
async function sendOTPByEmail(email, otp, mode) {
  mode = mode === "forgot" ? "Reset Password" : "Change Password"
  try {
    const mailOptions = {
      from: process.env.EMAIL_USERNAME,
      to: email,
      subject: `${mode} OTP Code`,
      text: `Your OTP code is ${otp}. It will expire in 10 minutes.`,
      html: `<p>Your ${mode} OTP code is <strong>${otp}</strong>. It will expire in 10 minutes. Kindly complete the ${mode.toLowerCase()} process using the provided OTP.</p>`,
    };

    await transporter.sendMail(mailOptions);
    // Store OTP in memory cache with 10 minute expiration (10 mins from now)
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
    // cache.put(email, { otp, expiresAt }, 10 * 60 * 1000);
    cache.put(email, { otp, expiresAt });
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}

// Verify OTP from cache with expiration check
function verifyOTP(email, otp) {
  const otpData = cache.get(email);
   if (!otpData) {
    throw new Error('OTP not found. Please request a new OTP');
  }

  // Check if OTP has expired
  if (Date.now() > otpData.expiresAt) {
    cache.del(email); // Clean up expired OTP
    throw new Error('OTP has expired. Please request a new OTP');
  }

  // Check if OTP matches
  if (otpData.otp !== otp) {
    throw new Error('Invalid OTP. Please try again');
  }

  return true;
}

module.exports = { generateOTP, sendOTPByEmail, verifyOTP };