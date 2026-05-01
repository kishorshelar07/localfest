const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F8F7FF; color: #1A1A2E; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(108, 71, 255, 0.08); }
    .header { background: #6C47FF; padding: 32px 40px; text-align: center; }
    .header h1 { color: white; font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
    .header p { color: rgba(255,255,255,0.8); margin-top: 4px; font-size: 14px; }
    .body { padding: 40px; }
    .greeting { font-size: 18px; font-weight: 600; margin-bottom: 16px; }
    p { font-size: 15px; line-height: 1.7; color: #4B4B6E; margin-bottom: 16px; }
    .otp-box { background: #F8F7FF; border: 2px solid #6C47FF; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0; }
    .otp-code { font-size: 40px; font-weight: 800; letter-spacing: 12px; color: #6C47FF; font-family: monospace; }
    .otp-timer { font-size: 13px; color: #9B9BB5; margin-top: 8px; }
    .btn { display: inline-block; background: #6C47FF; color: white; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 15px; margin: 16px 0; }
    .info-card { background: #F8F7FF; border-radius: 12px; padding: 20px; margin: 20px 0; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #E8E8F0; font-size: 14px; }
    .info-row:last-child { border-bottom: none; }
    .info-label { color: #9B9BB5; }
    .info-value { font-weight: 600; color: #1A1A2E; }
    .highlight { color: #FF6B35; font-weight: 700; }
    .footer { background: #F8F7FF; padding: 24px 40px; text-align: center; border-top: 1px solid #ECECF8; }
    .footer p { font-size: 13px; color: #9B9BB5; margin: 0; }
    .footer a { color: #6C47FF; text-decoration: none; }
    .warning { background: #FFF8F0; border-left: 4px solid #F59E0B; padding: 12px 16px; border-radius: 0 8px 8px 0; font-size: 14px; color: #92400E; margin: 16px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 LocalFest</h1>
      <p>Discover What's Happening Near You</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} LocalFest. Made with ❤️ for India's cities.</p>
      <p style="margin-top: 8px;"><a href="${process.env.APP_URL}">Visit LocalFest</a> · <a href="${process.env.APP_URL}/unsubscribe">Unsubscribe</a></p>
    </div>
  </div>
</body>
</html>
`;

const emailTemplates = {
  otpVerification: (name, otp) => baseTemplate(`
    <p class="greeting">Hi ${name}! 👋</p>
    <p>Welcome to LocalFest! You're one step away from discovering amazing events near you.</p>
    <p>Use this OTP to verify your email address:</p>
    <div class="otp-box">
      <div class="otp-code">${otp}</div>
      <div class="otp-timer">⏳ Expires in 10 minutes</div>
    </div>
    <div class="warning">Never share this OTP with anyone. LocalFest will never ask for your OTP.</div>
    <p>If you didn't create a LocalFest account, please ignore this email.</p>
  `),

  passwordReset: (name, resetUrl) => baseTemplate(`
    <p class="greeting">Hi ${name},</p>
    <p>We received a request to reset your LocalFest password. Click the button below to create a new password:</p>
    <div style="text-align: center; margin: 32px 0;">
      <a href="${resetUrl}" class="btn">Reset My Password</a>
    </div>
    <div class="warning">This link expires in 30 minutes. If you didn't request a password reset, please ignore this email — your account is safe.</div>
    <p style="font-size: 13px; color: #9B9BB5;">Or copy this link: ${resetUrl}</p>
  `),

  bookingConfirmed: (name, booking, event) => baseTemplate(`
    <p class="greeting">Booking Confirmed! 🎟️</p>
    <p>Hi ${name}, your tickets for <strong>${event.title}</strong> are confirmed!</p>
    <div class="info-card">
      <div class="info-row"><span class="info-label">Booking ID</span><span class="info-value highlight">${booking.bookingId}</span></div>
      <div class="info-row"><span class="info-label">Event</span><span class="info-value">${event.title}</span></div>
      <div class="info-row"><span class="info-label">Date</span><span class="info-value">${new Date(event.startDate).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
      <div class="info-row"><span class="info-label">Time</span><span class="info-value">${event.startTime}</span></div>
      <div class="info-row"><span class="info-label">Venue</span><span class="info-value">${event.venue.name}, ${event.venue.city}</span></div>
      <div class="info-row"><span class="info-label">Total Paid</span><span class="info-value">₹${booking.totalAmount.toLocaleString('en-IN')}</span></div>
    </div>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${process.env.FRONTEND_URL}/dashboard/bookings/${booking.bookingId}" class="btn">View My Tickets</a>
    </div>
    <p style="font-size: 13px; color: #9B9BB5;">Show your QR code at the venue entrance. Have a great time! 🎊</p>
  `),

  eventReminder: (name, event, hoursUntil) => baseTemplate(`
    <p class="greeting">Event Starting ${hoursUntil === 24 ? 'Tomorrow' : 'Soon'}! ⏰</p>
    <p>Hi ${name}, just a reminder that <strong>${event.title}</strong> starts in ${hoursUntil} hours!</p>
    <div class="info-card">
      <div class="info-row"><span class="info-label">Event</span><span class="info-value">${event.title}</span></div>
      <div class="info-row"><span class="info-label">Date & Time</span><span class="info-value">${new Date(event.startDate).toLocaleDateString('en-IN')} at ${event.startTime}</span></div>
      <div class="info-row"><span class="info-label">Venue</span><span class="info-value">${event.venue.name}, ${event.venue.address}</span></div>
    </div>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${process.env.FRONTEND_URL}/dashboard/bookings" class="btn">View My Ticket</a>
    </div>
    <p>Don't forget to bring your QR code ticket! See you there 🎉</p>
  `),

  eventCancelled: (name, event, refundInfo) => baseTemplate(`
    <p class="greeting">Event Cancelled 😔</p>
    <p>Hi ${name}, we're sorry to inform you that <strong>${event.title}</strong> has been cancelled by the organizer.</p>
    ${refundInfo ? `
    <div class="info-card">
      <div class="info-row"><span class="info-label">Refund Amount</span><span class="info-value highlight">₹${refundInfo.amount.toLocaleString('en-IN')}</span></div>
      <div class="info-row"><span class="info-label">Refund Timeline</span><span class="info-value">5-7 business days</span></div>
    </div>
    <p>Your refund will be processed to your original payment method within 5-7 business days.</p>
    ` : '<p>This was a free event, so no refund is required.</p>'}
    <p>We apologize for the inconvenience. Explore other amazing events near you!</p>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${process.env.FRONTEND_URL}/events" class="btn">Discover Events</a>
    </div>
  `),

  organizerApproved: (name, orgName) => baseTemplate(`
    <p class="greeting">You're Approved! 🎉</p>
    <p>Hi ${name}, congratulations! Your organizer application for <strong>${orgName}</strong> has been approved.</p>
    <p>You can now:</p>
    <ul style="padding-left: 20px; color: #4B4B6E; line-height: 2;">
      <li>Create and publish events on LocalFest</li>
      <li>Sell tickets to thousands of local attendees</li>
      <li>Access real-time analytics and revenue tracking</li>
      <li>Use our QR-based check-in system</li>
    </ul>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${process.env.FRONTEND_URL}/organizer-dashboard" class="btn">Go to My Dashboard</a>
    </div>
  `),

  organizerRejected: (name, reason) => baseTemplate(`
    <p class="greeting">Application Update</p>
    <p>Hi ${name}, we've reviewed your organizer application and unfortunately we cannot approve it at this time.</p>
    <div class="info-card">
      <p style="margin: 0;"><strong>Reason:</strong> ${reason}</p>
    </div>
    <p>You're welcome to reapply once you've addressed the above points. If you have questions, contact us at support@localfest.in</p>
  `),

  payoutProcessed: (name, amount, transactionId) => baseTemplate(`
    <p class="greeting">Payout Processed! 💰</p>
    <p>Hi ${name}, your payout of <span class="highlight">₹${amount.toLocaleString('en-IN')}</span> has been processed!</p>
    <div class="info-card">
      <div class="info-row"><span class="info-label">Amount</span><span class="info-value highlight">₹${amount.toLocaleString('en-IN')}</span></div>
      <div class="info-row"><span class="info-label">Transaction ID</span><span class="info-value">${transactionId}</span></div>
      <div class="info-row"><span class="info-label">Timeline</span><span class="info-value">1-3 business days</span></div>
    </div>
    <p>The amount will reflect in your bank account within 1-3 business days.</p>
    <div style="text-align: center; margin: 24px 0;">
      <a href="${process.env.FRONTEND_URL}/organizer-dashboard/payouts" class="btn">View Payout History</a>
    </div>
  `),
};

module.exports = { emailTemplates };
