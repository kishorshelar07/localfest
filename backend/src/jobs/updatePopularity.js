const cron = require('node-cron');
const Event = require('../models/Event');
const logger = require('../config/logger');

// ─── Recalculate Popularity Scores ────────────────────────────────────────────
// Runs every 6 hours
cron.schedule('0 */6 * * *', async () => {
  try {
    const events = await Event.find({ status: 'approved' }).select('views totalTicketsSold wishlistCount');
    const bulkOps = events.map((e) => ({
      updateOne: {
        filter: { _id: e._id },
        update: { $set: { popularityScore: (e.views * 0.3) + (e.totalTicketsSold * 0.5) + (e.wishlistCount * 0.2) } },
      },
    }));
    if (bulkOps.length > 0) await Event.bulkWrite(bulkOps);
    logger.info(`Popularity scores updated for ${events.length} events`);
  } catch (err) {
    logger.error(`Popularity update cron error: ${err.message}`);
  }
});

logger.info('✅ Popularity score cron job scheduled');
