const mongoose = require('mongoose');

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userName: String,
    userEmail: String,
    eventTitle: String,
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
  }, { timestamps: true });
schema.index({ userId: 1, eventId: 1 }, { unique: true });
module.exports = mongoose.model('Booking', schema);
