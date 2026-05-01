const Razorpay = require('razorpay');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const createRazorpayOrder = async ({ amount, currency = 'INR', receipt, notes = {} }) => {
  const order = await razorpay.orders.create({
    amount: Math.round(amount * 100), // Razorpay works in paise
    currency,
    receipt,
    notes,
  });
  return order;
};

module.exports = { razorpay, createRazorpayOrder };
