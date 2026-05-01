const cron = require('node-cron');
const Event = require('../models/Event');
const OrganizerProfile = require('../models/OrganizerProfile');
const Booking = require('../models/Booking');
const logger = require('../config/logger');

// ─── Mark Past Events as Completed ───────────────────────────────────────────
// Runs daily at midnight
cron.schedule('0 0 * * *', async () => {
  try {
    const result = await Event.updateMany(
      { status: 'approved', endDate: { $lt: new Date() } },
      { $set: { status: 'completed' } }
    );
    logger.info(`Marked ${result.modifiedCount} events as completed`);

    // Update organizer stats
    const completedEvents = await Event.find({ status: 'completed', updatedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
    for (const event of completedEvents) {
      await OrganizerProfile.findOneAndUpdate(
        { userId: event.organizer },
        { $inc: { totalEventsHosted: 1, totalTicketsSold: event.totalTicketsSold } }
      );
    }
  } catch (err) {
    logger.error(`Mark completed cron error: ${err.message}`);
  }
});

logger.info('✅ Mark completed cron job scheduled');
