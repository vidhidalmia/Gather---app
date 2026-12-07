const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    title: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    date: { type: Date, required: true },
    startTime: String,
    venue: String,
    city: String,
    address: String,
    price: Number,
    bookingFee: Number,
    currency: { type: String, default: 'INR' },
    capacity: { type: Number, required: true, min: 1 },
    booked: { type: Number, default: 0, min: 0 },
    seedKey: { type: String, unique: true, sparse: true }
  }, { timestamps: true });

module.exports = mongoose.model('Event', schema);
