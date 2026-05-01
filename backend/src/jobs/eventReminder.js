const cron = require('node-cron');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { Notification } = require('../models/index');
const { sendEmail } = require('../config/mailer');
const { emailTemplates } = require('../utils/emailTemplates');
const logger = require('../config/logger');

// ─── Send 24-hour reminders ────────────────────────────────────────────────────
// Runs every hour
cron.schedule('0 * * * *', async () => {
  try {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const window = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    const events = await Event.find({
      status: 'approved',
      startDate: { $gte: in24h, $lte: window },
      reminderSent24h: false,
    });

    for (const event of events) {
      const bookings = await Booking.find({
        event: event._id,
        paymentStatus: 'paid',
        bookingStatus: 'confirmed',
      }).populate('user', 'name email');

      const promises = bookings.map((b) => Promise.allSettled([
        sendEmail({
          to: b.user.email,
          subject: `Reminder: "${event.title}" starts tomorrow!`,
          html: emailTemplates.eventReminder(b.user.name, event, 24),
        }),
        Notification.create({
          user: b.user._id,
          type: 'event_reminder_24h',
          title: '⏰ Event Tomorrow!',
          message: `"${event.title}" starts tomorrow at ${event.startTime}. Don't forget your ticket!`,
          data: { eventSlug: event.slug },
        }),
      ]));

      await Promise.allSettled(promises);
      await Event.findByIdAndUpdate(event._id, { reminderSent24h: true });
      logger.info(`24h reminder sent for event: ${event.title}`);
    }
  } catch (err) {
    logger.error(`Event reminder cron error: ${err.message}`);
  }
});

// ─── Send 2-hour reminders ─────────────────────────────────────────────────────
// Runs every 15 minutes
cron.schedule('*/15 * * * *', async () => {
  try {
    const now = new Date();
    const in2h = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    const window = new Date(now.getTime() + 2.25 * 60 * 60 * 1000);

    const events = await Event.find({
      status: 'approved',
      startDate: { $gte: in2h, $lte: window },
      reminderSent2h: false,
    });

    for (const event of events) {
      const bookings = await Booking.find({
        event: event._id,
        paymentStatus: 'paid',
        bookingStatus: 'confirmed',
      }).populate('user', 'name email');

      const promises = bookings.map((b) => Promise.allSettled([
        sendEmail({
          to: b.user.email,
          subject: `Starting in 2 hours: "${event.title}"!`,
          html: emailTemplates.eventReminder(b.user.name, event, 2),
        }),
        Notification.create({
          user: b.user._id,
          type: 'event_reminder_2h',
          title: '🎉 Event in 2 Hours!',
          message: `"${event.title}" starts in 2 hours. Get ready!`,
          data: { eventSlug: event.slug },
        }),
      ]));

      await Promise.allSettled(promises);
      await Event.findByIdAndUpdate(event._id, { reminderSent2h: true });
      logger.info(`2h reminder sent for event: ${event.title}`);
    }
  } catch (err) {
    logger.error(`2h reminder cron error: ${err.message}`);
  }
});

logger.info('✅ Event reminder cron jobs scheduled');
