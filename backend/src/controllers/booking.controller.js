const crypto = require('crypto');
const mongoose = require('mongoose');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const { Notification } = require('../models/index');
const { createRazorpayOrder } = require('../config/razorpay');
const { sendEmail } = require('../config/mailer');
const { emailTemplates } = require('../utils/emailTemplates');
const AppError = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');

const PLATFORM_FEE_PERCENT = parseFloat(process.env.PLATFORM_FEE_PERCENT || '5');

// ─── Generate unique QR code string ──────────────────────────────────────────
const generateQRCodeString = (eventId, bookingId, ticketIndex) => {
  const hash = crypto.createHash('sha256')
    .update(`${eventId}-${bookingId}-${ticketIndex}-${uuidv4()}`)
    .digest('hex')
    .substring(0, 16)
    .toUpperCase();
  return `LF-${eventId.toString().substring(0, 8)}-${bookingId}-${ticketIndex}-${hash}`;
};

// ─── Initiate Booking (Create Razorpay Order) ─────────────────────────────────
exports.initiateBooking = catchAsync(async (req, res, next) => {
  const { eventId, tickets } = req.body;
  // tickets: [{ ticketTypeId, quantity }]

  if (!eventId || !tickets || !Array.isArray(tickets) || tickets.length === 0) {
    return next(new AppError('Event ID and ticket selections are required', 400));
  }

  const event = await Event.findById(eventId);
  if (!event) return next(new AppError('Event not found', 404));
  if (event.status !== 'approved') return next(new AppError('Event is not available for booking', 400));
  if (new Date() > event.startDate) return next(new AppError('Event has already started', 400));

  // Validate each ticket selection
  let totalAmount = 0;
  const validatedTickets = [];

  for (const sel of tickets) {
    const ticketType = event.ticketTypes.id(sel.ticketTypeId);
    if (!ticketType) return next(new AppError(`Ticket type ${sel.ticketTypeId} not found`, 400));
    if (!ticketType.isActive) return next(new AppError(`Ticket type "${ticketType.name}" is no longer available`, 400));

    // Check sales window
    const now = new Date();
    if (ticketType.salesStartDate && now < ticketType.salesStartDate) {
      return next(new AppError(`Sales for "${ticketType.name}" have not started yet`, 400));
    }
    if (ticketType.salesEndDate && now > ticketType.salesEndDate) {
      return next(new AppError(`Sales for "${ticketType.name}" have ended`, 400));
    }

    // Check availability
    if (sel.quantity > ticketType.availableQuantity) {
      return next(new AppError(`Only ${ticketType.availableQuantity} tickets available for "${ticketType.name}"`, 400));
    }
    if (sel.quantity > ticketType.maxPerPerson) {
      return next(new AppError(`Maximum ${ticketType.maxPerPerson} tickets per person for "${ticketType.name}"`, 400));
    }
    if (sel.quantity < 1) return next(new AppError('Quantity must be at least 1', 400));

    totalAmount += ticketType.price * sel.quantity;
    validatedTickets.push({
      ticketTypeId: ticketType._id,
      ticketTypeName: ticketType.name,
      price: ticketType.price,
      quantity: sel.quantity,
    });
  }

  // For free events, skip Razorpay
  if (totalAmount === 0) {
    return await processFreeBooking(req, res, event, validatedTickets);
  }

  const platformFee = Math.round((totalAmount * PLATFORM_FEE_PERCENT) / 100 * 100) / 100;
  const organizerAmount = Math.round((totalAmount - platformFee) * 100) / 100;

  // Create Razorpay order
  const receipt = `lf_${Date.now()}`;
  const razorpayOrder = await createRazorpayOrder({
    amount: totalAmount,
    currency: 'INR',
    receipt,
    notes: {
      eventId: eventId.toString(),
      userId: req.user._id.toString(),
      eventTitle: event.title,
    },
  });

  // Create pending booking
  const booking = await Booking.create({
    user: req.user._id,
    event: eventId,
    tickets: validatedTickets,
    totalAmount,
    platformFee,
    organizerAmount,
    paymentStatus: 'pending',
    razorpayOrderId: razorpayOrder.id,
    holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10-min hold
  });

  res.status(200).json({
    success: true,
    data: {
      bookingId: booking._id,
      razorpayOrderId: razorpayOrder.id,
      amount: totalAmount,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
      event: { title: event.title, coverImage: event.coverImage },
    },
  });
});

// ─── Process Free Booking ─────────────────────────────────────────────────────
const processFreeBooking = async (req, res, event, validatedTickets) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Atomically decrement available quantities
    for (const ticket of validatedTickets) {
      const updateResult = await Event.updateOne(
        {
          _id: event._id,
          'ticketTypes._id': ticket.ticketTypeId,
          'ticketTypes.availableQuantity': { $gte: ticket.quantity },
        },
        {
          $inc: {
            'ticketTypes.$.soldQuantity': ticket.quantity,
            'ticketTypes.$.availableQuantity': -ticket.quantity,
            totalTicketsSold: ticket.quantity,
          },
        },
        { session }
      );
      if (updateResult.modifiedCount === 0) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: `Not enough tickets available for "${ticket.ticketTypeName}"` });
      }
    }

    // Generate QR codes
    const bookingRef = uuidv4().substring(0, 8).toUpperCase();
    const ticketsWithQR = validatedTickets.map((t, i) => ({
      ...t,
      qrCode: generateQRCodeString(event._id, bookingRef, i),
      isScanned: false,
    }));

    const booking = await Booking.create([{
      user: req.user._id,
      event: event._id,
      tickets: ticketsWithQR,
      totalAmount: 0,
      platformFee: 0,
      organizerAmount: 0,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
    }], { session });

    await session.commitTransaction();

    // Send confirmation email
    sendEmail({
      to: req.user.email,
      subject: `Booking Confirmed: ${event.title}`,
      html: emailTemplates.bookingConfirmed(req.user.name, booking[0], event),
    }).catch(() => {});

    // Create notification
    Notification.create({
      user: req.user._id,
      type: 'booking_confirmed',
      title: 'Booking Confirmed!',
      message: `Your free tickets for "${event.title}" are confirmed.`,
      data: { bookingId: booking[0].bookingId, eventSlug: event.slug },
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Free tickets booked successfully!',
      data: { booking: booking[0] },
    });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

// ─── Verify Payment & Confirm Booking ────────────────────────────────────────
exports.verifyPayment = catchAsync(async (req, res, next) => {
  const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return next(new AppError('Payment verification data incomplete', 400));
  }

  // Verify HMAC-SHA256 signature
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    await Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'failed' });
    return next(new AppError('Payment verification failed. Invalid signature.', 400));
  }

  // Find pending booking
  const booking = await Booking.findOne({
    _id: bookingId,
    razorpayOrderId,
    paymentStatus: 'pending',
    user: req.user._id,
  }).populate('event');

  if (!booking) return next(new AppError('Booking not found or already processed', 404));

  // Check hold expiry
  if (booking.holdExpiresAt && new Date() > booking.holdExpiresAt) {
    await Booking.findByIdAndUpdate(bookingId, { paymentStatus: 'failed' });
    return next(new AppError('Payment session expired. Please try again.', 400));
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Atomically decrement ticket quantities
    for (const ticket of booking.tickets) {
      const updateResult = await Event.updateOne(
        {
          _id: booking.event._id,
          'ticketTypes._id': ticket.ticketTypeId,
          'ticketTypes.availableQuantity': { $gte: ticket.quantity },
        },
        {
          $inc: {
            'ticketTypes.$.soldQuantity': ticket.quantity,
            'ticketTypes.$.availableQuantity': -ticket.quantity,
            totalTicketsSold: ticket.quantity,
          },
        },
        { session }
      );
      if (updateResult.modifiedCount === 0) {
        await session.abortTransaction();
        return res.status(400).json({ success: false, message: 'Tickets no longer available. Payment will be refunded.' });
      }
    }

    // Generate QR codes for each ticket
    const ticketsWithQR = booking.tickets.map((t, i) => ({
      ...t.toObject(),
      qrCode: generateQRCodeString(booking.event._id, booking.bookingId, i),
      isScanned: false,
    }));

    // Update booking to confirmed
    booking.tickets = ticketsWithQR;
    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    booking.razorpayPaymentId = razorpayPaymentId;
    booking.razorpaySignature = razorpaySignature;
    booking.holdExpiresAt = undefined;
    await booking.save({ session });

    await session.commitTransaction();

    // Post-payment actions (async, non-blocking)
    const event = booking.event;
    sendEmail({
      to: req.user.email,
      subject: `Booking Confirmed: ${event.title}`,
      html: emailTemplates.bookingConfirmed(req.user.name, booking, event),
    }).catch(() => {});

    Notification.create({
      user: req.user._id,
      type: 'booking_confirmed',
      title: 'Booking Confirmed! 🎟️',
      message: `Your tickets for "${event.title}" are confirmed. Booking ID: ${booking.bookingId}`,
      data: { bookingId: booking.bookingId, eventSlug: event.slug },
    }).catch(() => {});

    res.status(200).json({
      success: true,
      message: 'Payment verified and booking confirmed!',
      data: { booking: { ...booking.toObject(), razorpaySignature: undefined } },
    });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
});

// ─── Get Booking Detail ───────────────────────────────────────────────────────
exports.getBooking = catchAsync(async (req, res, next) => {
  const { bookingId } = req.params;

  const booking = await Booking.findOne({
    $or: [{ _id: mongoose.isValidObjectId(bookingId) ? bookingId : null }, { bookingId: bookingId.toUpperCase() }],
    user: req.user._id,
  })
    .populate('event', 'title slug coverImage startDate endDate startTime venue organizer')
    .populate({ path: 'event', populate: { path: 'organizer', select: 'name' } })
    .lean();

  if (!booking) return next(new AppError('Booking not found', 404));

  // Generate QR code data URLs for display
  const ticketsWithQRImages = await Promise.all(
    booking.tickets.map(async (ticket) => ({
      ...ticket,
      qrCodeImage: await QRCode.toDataURL(ticket.qrCode, { width: 300, margin: 2, color: { dark: '#1A1A2E', light: '#FFFFFF' } }),
    }))
  );

  res.status(200).json({
    success: true,
    data: { booking: { ...booking, tickets: ticketsWithQRImages } },
  });
});

// ─── Cancel Booking ───────────────────────────────────────────────────────────
exports.cancelBooking = catchAsync(async (req, res, next) => {
  const { bookingId } = req.params;
  const { reason } = req.body;

  const booking = await Booking.findOne({ bookingId: bookingId.toUpperCase(), user: req.user._id })
    .populate('event', 'isRefundable startDate title');

  if (!booking) return next(new AppError('Booking not found', 404));
  if (booking.bookingStatus === 'cancelled') return next(new AppError('Booking is already cancelled', 400));
  if (booking.bookingStatus === 'attended') return next(new AppError('Cannot cancel an attended booking', 400));

  // Check cancellation eligibility (event must not have started)
  if (new Date() >= booking.event.startDate) {
    return next(new AppError('Cannot cancel booking after event has started', 400));
  }

  booking.bookingStatus = 'cancelled';
  booking.cancellationReason = reason || 'Cancelled by user';
  booking.cancelledAt = new Date();

  if (booking.paymentStatus === 'paid' && booking.totalAmount > 0 && booking.event.isRefundable) {
    booking.paymentStatus = 'refunded';
    booking.refundInitiatedAt = new Date();
    // In production: initiate Razorpay refund here
    // await razorpay.payments.refund(booking.razorpayPaymentId, { amount: booking.totalAmount * 100 });
  }

  await booking.save();

  // Restore ticket quantities
  for (const ticket of booking.tickets) {
    await Event.updateOne(
      { _id: booking.event._id, 'ticketTypes._id': ticket.ticketTypeId },
      {
        $inc: {
          'ticketTypes.$.soldQuantity': -ticket.quantity,
          'ticketTypes.$.availableQuantity': ticket.quantity,
          totalTicketsSold: -ticket.quantity,
        },
      }
    );
  }

  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully',
    data: { refundInitiated: booking.paymentStatus === 'refunded' },
  });
});
