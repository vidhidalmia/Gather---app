const fs = require('node:fs');
const path = require('node:path');

process.chdir(__dirname);

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Keep existing project files if you run setup again.
  if (!fs.existsSync(file)) fs.writeFileSync(file, content.trim() + '\n');
}

const models = {
  User: `
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
  `,
  Event: `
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
  `,
  Booking: `
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userName: String,
    userEmail: String,
    eventTitle: String,
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
  `,
  Category: `
    name: { type: String, required: true, unique: true }
  `,
  Session: `
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 }
  `,
  ContactMessage: `
    name: String,
    email: String,
    subject: String,
    message: String,
    read: { type: Boolean, default: false }
  `
};

for (const [name, fields] of Object.entries(models)) {
  const index = name === 'Booking'
    ? 'schema.index({ userId: 1, eventId: 1 }, { unique: true });'
    : '';

  write(`models/${name}.js`, `
const mongoose = require('mongoose');

const schema = new mongoose.Schema({${fields}}, { timestamps: true });
${index}
module.exports = mongoose.model('${name}', schema);
  `);
}

write('seed/demoCatalog.js', `
module.exports = {
  categories: ['Technology'],
  events: [{
    seedKey: 'community-build-night',
    title: 'Community Build Night',
    category: 'Technology',
    description: 'A fictional hands-on evening for local developers.',
    date: '2027-04-10',
    city: 'Mumbai',
    capacity: 40,
    price: 0,
    bookingFee: 0
  }]
};
`);

write('scripts/start-demo.js', `
require('dotenv').config();
process.env.USE_MEMORY_DB = String(process.env.DEMO_USE_MONGO_URI !== 'true');
process.env.SEED_DEMO_DATA = 'true';
require('../server').startServer();
`);

console.log('Gather backend files are ready.');