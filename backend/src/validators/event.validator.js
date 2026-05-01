const { body, query } = require('express-validator');

const CATEGORIES = ['music', 'comedy', 'workshop', 'food', 'sports', 'art', 'cultural', 'networking', 'kids', 'fitness', 'tech', 'other'];

exports.createEventValidator = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('description').notEmpty().withMessage('Description is required').isLength({ max: 50000 }).withMessage('Description too long'),
  body('startDate').isISO8601().withMessage('Invalid start date').toDate(),
  body('endDate').isISO8601().withMessage('Invalid end date').toDate()
    .custom((endDate, { req }) => {
      if (endDate <= new Date(req.body.startDate)) throw new Error('End date must be after start date');
      return true;
    }),
  body('startTime').notEmpty().withMessage('Start time is required'),
  body('endTime').notEmpty().withMessage('End time is required'),
  body('venue.name').trim().notEmpty().withMessage('Venue name is required'),
  body('venue.address').trim().notEmpty().withMessage('Venue address is required'),
  body('venue.city').trim().notEmpty().withMessage('City is required'),
  body('venue.state').trim().notEmpty().withMessage('State is required'),
  body('isOnline').isBoolean().withMessage('isOnline must be boolean'),
  body('ticketTypes').isArray({ min: 1 }).withMessage('At least one ticket type is required'),
  body('ticketTypes.*.name').trim().notEmpty().withMessage('Ticket type name is required'),
  body('ticketTypes.*.price').isFloat({ min: 0 }).withMessage('Price must be 0 or positive'),
  body('ticketTypes.*.totalQuantity').isInt({ min: 1 }).withMessage('Total quantity must be at least 1'),
  body('ticketTypes.*.maxPerPerson').optional().isInt({ min: 1, max: 10 }).withMessage('Max per person must be 1-10'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
];

exports.updateEventValidator = [
  body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
  body('category').optional().isIn(CATEGORIES).withMessage(`Invalid category`),
  body('description').optional().isLength({ max: 50000 }).withMessage('Description too long'),
  body('startDate').optional().isISO8601().withMessage('Invalid start date').toDate(),
  body('endDate').optional().isISO8601().withMessage('Invalid end date').toDate(),
  body('ticketTypes.*.price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or positive'),
];

exports.discoverEventsValidator = [
  query('lat').optional().isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  query('lng').optional().isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude'),
  query('radius').optional().isFloat({ min: 1, max: 500 }).withMessage('Radius must be 1-500 km'),
  query('category').optional().isIn([...CATEGORIES, '']),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
];

exports.reviewValidator = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').trim().notEmpty().withMessage('Review title is required').isLength({ max: 200 }),
  body('body').trim().notEmpty().withMessage('Review body is required').isLength({ min: 20, max: 2000 }).withMessage('Review must be 20-2000 characters'),
];
