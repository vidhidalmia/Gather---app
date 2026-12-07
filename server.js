const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');
require('dotenv').config();

const User = require('./models/User');
const Event = require('./models/Event');
const Booking = require('./models/Booking');
const Category = require('./models/Category');
const Session = require('./models/Session');
const ContactMessage = require('./models/ContactMessage');
const demoCatalog = require('./seed/demoCatalog');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const SESSION_COOKIE = 'gather_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const rateBuckets = new Map();
let memoryMongo;

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
const allowedOrigins = new Set((process.env.CORS_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean));
app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (!origin) return next();
  let sameOrigin = false;
  try {
    const parsedOrigin = new URL(origin);
    const requestHost = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
    const requestProtocol = String(req.get('x-forwarded-proto') || req.protocol || '').split(',')[0].trim().replace(/:$/, '').toLowerCase();
    sameOrigin = parsedOrigin.host.toLowerCase() === requestHost && parsedOrigin.protocol.replace(/:$/, '').toLowerCase() === requestProtocol;
  } catch { /* A malformed or opaque Origin is not same-origin. */ }
  if (sameOrigin) return next();
  if (!allowedOrigins.has(origin)) return res.status(403).json({ success: false, message: 'Origin is not allowed by CORS.' });
  return cors({ credentials: true, origin })(req, res, next);
});
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', etag: true, maxAge: '1h' }));

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const piece of raw.split(';')) {
    const [key, ...value] = piece.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return null;
}
function tokenDigest(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
async function issueSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  await Session.create({ userId: user._id, tokenHash: tokenDigest(token), expiresAt: new Date(Date.now() + SESSION_TTL_MS) });
  return token;
}
function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secure}`);
}
function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}
function requireClientHeader(req, res, next) {
  if (req.get('X-Requested-With') !== 'GatherApp') return res.status(403).json({ success: false, message: 'Request validation failed.' });
  next();
}
async function requireAuth(req, res, next) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) { clearSessionCookie(res); return res.status(401).json({ success: false, message: 'Please sign in to continue.' }); }
  const session = await Session.findOne({ tokenHash: tokenDigest(token), expiresAt: { $gt: new Date() } });
  if (!session) { clearSessionCookie(res); return res.status(401).json({ success: false, message: 'Please sign in to continue.' }); }
  const user = await User.findById(session.userId).select('_id name email role');
  if (!user) {
    await Session.deleteOne({ _id: session._id });
    clearSessionCookie(res);
    return res.status(401).json({ success: false, message: 'Your session is no longer valid.' });
  }
  req.user = user;
  req.sessionId = session._id;
  req.sessionToken = token;
  next();
}
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'Administrator access required.' });
  next();
}
function validObjectId(value) { return mongoose.isValidObjectId(value); }
function cleanEmail(value) { return String(value || '').trim().toLowerCase(); }
function publicUser(user) { return { id: String(user._id), name: user.name, email: user.email, role: user.role }; }
function publicEvent(event) {
  return { id: String(event._id), title: event.title, category: event.category, description: event.description, date: event.date.toISOString().slice(0, 10), startTime: event.startTime || null, venue: event.venue || null, city: event.city || null, address: event.address || null, price: Number.isFinite(event.price) ? event.price : null, bookingFee: Number.isFinite(event.bookingFee) ? event.bookingFee : null, currency: event.currency || 'INR', capacity: event.capacity, booked: event.booked };
}
function publicBooking(booking) {
  return { id: String(booking._id), userId: String(booking.userId), userEmail: booking.userEmail, userName: booking.userName, eventId: String(booking.eventId), eventTitle: booking.eventTitle, status: booking.status, createdAt: booking.createdAt };
}
function validateEvent(input) {
  const title = String(input?.title || '').trim();
  const category = String(input?.category || '').trim();
  const description = String(input?.description || '').trim();
  const rawDate = String(input?.date || '').trim();
  const capacity = Number(input?.capacity);
  const startTime = String(input?.startTime || '').trim();
  const venue = String(input?.venue || '').trim();
  const city = String(input?.city || '').trim();
  const address = String(input?.address || '').trim();
  const optionalPrice = value => value === '' || value == null ? null : Number(value);
  const price = optionalPrice(input?.price);
  const bookingFee = optionalPrice(input?.bookingFee);
  if (title.length < 3 || title.length > 120) return 'Title must be between 3 and 120 characters.';
  if (category.length < 2 || category.length > 50) return 'Choose a valid category.';
  if (description.length < 10 || description.length > 3000) return 'Description must be between 10 and 3000 characters.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || Number.isNaN(Date.parse(`${rawDate}T00:00:00.000Z`))) return 'Enter a valid event date.';
  if (startTime && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime)) return 'Enter a valid start time in 24-hour HH:MM format.';
  if (venue.length > 120 || city.length > 80 || address.length > 240) return 'Venue, city, or address is too long.';
  if (price !== null && (!Number.isInteger(price) || price < 0 || price > 1000000)) return 'Ticket price must be a whole number between ₹0 and ₹1,000,000.';
  if (bookingFee !== null && (!Number.isInteger(bookingFee) || bookingFee < 0 || bookingFee > 100000)) return 'Booking fee must be a whole number between ₹0 and ₹100,000.';
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000000) return 'Capacity must be a whole number greater than zero.';
  return null;
}
function eventFields(input) {
  const optionalPrice = value => value === '' || value == null ? null : Number(value);
  return {
    title: String(input.title).trim(), category: String(input.category).trim(), description: String(input.description).trim(),
    date: new Date(`${input.date}T00:00:00.000Z`), startTime: String(input.startTime || '').trim() || null,
    venue: String(input.venue || '').trim() || null, city: String(input.city || '').trim() || null, address: String(input.address || '').trim() || null,
    price: optionalPrice(input.price), bookingFee: optionalPrice(input.bookingFee), currency: 'INR', capacity: Number(input.capacity)
  };
}
function authRateLimit(req, res, next) {
  const now = Date.now();
  const key = `auth:${req.ip}`;
  const record = rateBuckets.get(key);
  if (!record || record.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return next();
  }
  record.count += 1;
  if (record.count > 30) return res.status(429).json({ success: false, message: 'Too many attempts. Please wait a few minutes and try again.' });
  next();
}

app.get('/api/health', (req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

app.post('/api/register', requireClientHeader, authRateLimit, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = cleanEmail(req.body?.email);
  const password = String(req.body?.password || '');
  if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'user' });
  const token = await issueSession(user);
  setSessionCookie(res, token);
  res.status(201).json({ success: true, user: publicUser(user) });
});

app.post('/api/login', requireClientHeader, authRateLimit, async (req, res) => {
  const email = cleanEmail(req.body?.email);
  const password = String(req.body?.password || '');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
  const token = await issueSession(user);
  setSessionCookie(res, token);
  res.json({ success: true, user: publicUser(user) });
});

app.get('/api/me', requireAuth, (req, res) => res.json({ success: true, user: publicUser(req.user) }));
app.post('/api/logout', requireClientHeader, async (req, res) => {
  const token = readCookie(req, SESSION_COOKIE);
  if (token) await Session.deleteOne({ tokenHash: tokenDigest(token) });
  clearSessionCookie(res);
  res.json({ success: true });
});
app.put('/api/profile', requireClientHeader, requireAuth, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
  const user = await User.findByIdAndUpdate(req.user._id, { name }, { new: true, runValidators: true }).select('_id name email role');
  await Booking.updateMany({ userId: req.user._id }, { userName: name });
  res.json({ success: true, user: publicUser(user) });
});

app.get('/api/events', async (req, res) => {
  const events = await Event.find().sort({ date: 1, title: 1 });
  res.json(events.map(publicEvent));
});
app.post('/api/events', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  const problem = validateEvent(req.body);
  if (problem) return res.status(400).json({ success: false, message: problem });
  const event = await Event.create(eventFields(req.body));
  res.status(201).json({ success: true, event: publicEvent(event) });
});
app.patch('/api/events/:id', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event id.' });
  const problem = validateEvent(req.body);
  if (problem) return res.status(400).json({ success: false, message: problem });
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  if (Number(req.body.capacity) < event.booked) return res.status(400).json({ success: false, message: `Capacity cannot be lower than the ${event.booked} active bookings.` });
  Object.assign(event, eventFields(req.body));
  await event.save();
  await Booking.updateMany({ eventId: event._id }, { eventTitle: event.title });
  res.json({ success: true, event: publicEvent(event) });
});
app.delete('/api/events/:id', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event id.' });
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  await Booking.deleteMany({ eventId: event._id });
  res.json({ success: true });
});

app.get('/api/categories', async (req, res) => {
  const categories = await Category.find().sort({ name: 1 }).select('name');
  res.json(categories.map(item => item.name));
});
app.post('/api/categories', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (name.length < 2 || name.length > 50) return res.status(400).json({ success: false, message: 'Category name must be between 2 and 50 characters.' });
  await Category.create({ name });
  res.status(201).json({ success: true, name });
});
app.delete('/api/categories/:name', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  const name = req.params.name;
  if (await Event.exists({ category: name })) return res.status(409).json({ success: false, message: 'Move events out of this category before removing it.' });
  const result = await Category.deleteOne({ name });
  if (!result.deletedCount) return res.status(404).json({ success: false, message: 'Category not found.' });
  res.json({ success: true });
});

app.get('/api/bookings', requireAuth, async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user._id };
  const rows = await Booking.find(filter).sort({ createdAt: -1 });
  res.json(rows.map(publicBooking));
});
app.post('/api/bookings', requireClientHeader, requireAuth, async (req, res) => {
  const eventId = String(req.body?.eventId || '');
  if (!validObjectId(eventId)) return res.status(400).json({ success: false, message: 'Invalid event id.' });
  if (req.user.role === 'admin') return res.status(403).json({ success: false, message: 'Admin accounts cannot book events.' });
  const event = await Event.findOneAndUpdate({ _id: eventId, $expr: { $lt: ['$booked', '$capacity'] } }, { $inc: { booked: 1 } }, { returnDocument: 'after' });
  if (!event) return res.status(409).json({ success: false, message: 'This event is full or no longer available.' });
  try {
    const booking = await Booking.create({ userId: req.user._id, userEmail: req.user.email, userName: req.user.name, eventId: event._id, eventTitle: event.title, status: 'Pending' });
    res.status(201).json({ success: true, booking: publicBooking(booking) });
  } catch (err) {
    await Event.updateOne({ _id: event._id, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
    if (err?.code === 11000) return res.status(409).json({ success: false, message: 'You already have a booking for this event.' });
    throw err;
  }
});
app.delete('/api/bookings/:id', requireClientHeader, requireAuth, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid booking id.' });
  const filter = { _id: req.params.id };
  if (req.user.role !== 'admin') filter.userId = req.user._id;
  const booking = await Booking.findOneAndDelete(filter);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (booking.status !== 'Rejected') await Event.updateOne({ _id: booking.eventId, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
  res.json({ success: true });
});
app.patch('/api/bookings/:id/status', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid booking id.' });
  const status = String(req.body?.status || '');
  if (!['Pending', 'Approved', 'Rejected'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid booking status.' });
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
  if (booking.status === status) return res.json({ success: true, booking: publicBooking(booking) });
  let reserved = false;
  if (booking.status === 'Rejected' && status !== 'Rejected') {
    const event = await Event.findOneAndUpdate({ _id: booking.eventId, $expr: { $lt: ['$booked', '$capacity'] } }, { $inc: { booked: 1 } }, { returnDocument: 'after' });
    if (!event) return res.status(409).json({ success: false, message: 'The event is full; this booking cannot be restored.' });
    reserved = true;
  }
  const previousStatus = booking.status;
  booking.status = status;
  try {
    await booking.save();
    if (previousStatus !== 'Rejected' && status === 'Rejected') await Event.updateOne({ _id: booking.eventId, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
  } catch (err) {
    if (reserved) await Event.updateOne({ _id: booking.eventId, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
    throw err;
  }
  res.json({ success: true, booking: publicBooking(booking) });
});

app.post('/api/contact', requireClientHeader, authRateLimit, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = cleanEmail(req.body?.email);
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  if (name.length < 2 || name.length > 80) return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
  if (subject.length < 3 || subject.length > 120) return res.status(400).json({ success: false, message: 'Subject must be between 3 and 120 characters.' });
  if (message.length < 10 || message.length > 5000) return res.status(400).json({ success: false, message: 'Message must be between 10 and 5000 characters.' });
  await ContactMessage.create({ name, email, subject, message });
  res.status(201).json({ success: true, message: 'Thanks—your message has been sent.' });
});

app.get('/api/admin/data', requireAuth, requireAdmin, async (req, res) => {
  const [events, bookings, users, categories, messages] = await Promise.all([
    Event.find().sort({ date: 1, title: 1 }),
    Booking.find().sort({ createdAt: -1 }),
    User.find().select('_id name email role').sort({ name: 1 }),
    Category.find().sort({ name: 1 }).select('name'),
    ContactMessage.find().sort({ createdAt: -1 }).limit(100)
  ]);
  res.json({
    stats: { events: events.length, users: users.length, bookings: bookings.length },
    events: events.map(publicEvent), bookings: bookings.map(publicBooking),
    users: users.map(publicUser), categories: categories.map(category => category.name),
    messages: messages.map(message => ({ id: String(message._id), name: message.name, email: message.email, subject: message.subject, message: message.message, read: message.read, createdAt: message.createdAt }))
  });
});
app.patch('/api/admin/messages/:id/read', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid message id.' });
  const item = await ContactMessage.findByIdAndUpdate(req.params.id, { read: true }, { returnDocument: 'after' });
  if (!item) return res.status(404).json({ success: false, message: 'Message not found.' });
  res.json({ success: true });
});
app.delete('/api/admin/users/:id', requireClientHeader, requireAuth, requireAdmin, async (req, res) => {
  if (!validObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid user id.' });
  if (String(req.user._id) === req.params.id) return res.status(400).json({ success: false, message: 'You cannot remove your own active admin account.' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  const bookings = await Booking.find({ userId: user._id });
  for (const booking of bookings) {
    if (booking.status !== 'Rejected') await Event.updateOne({ _id: booking.eventId, booked: { $gt: 0 } }, { $inc: { booked: -1 } });
  }
  await Booking.deleteMany({ userId: user._id });
  await User.deleteOne({ _id: user._id });
  await Session.deleteMany({ userId: user._id });
  res.json({ success: true });
});

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found.' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err?.code === 11000) return res.status(409).json({ success: false, message: 'That record already exists.' });
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) return res.status(400).json({ success: false, message: 'Please check the submitted information.' });
  console.error('Request error:', err.message);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
});

async function seedConfiguredAdmin() {
  const email = cleanEmail(process.env.ADMIN_EMAIL);
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email && !password) return;
  if (!email || password.length < 12) throw new Error('Set both ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) to seed the administrator.');
  const existing = await User.findOne({ email });
  if (!existing) await User.create({ name: process.env.ADMIN_NAME || 'Gather Admin', email, password: await bcrypt.hash(password, 12), role: 'admin' });
  else if (existing.role !== 'admin') throw new Error('ADMIN_EMAIL is already registered as a non-admin user.');
}
async function seedCategories() {
  const allCategories = [...new Set(['Technology', 'Design', 'Business', ...demoCatalog.categories])];
  await Promise.all(allCategories.map(name => Category.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true })));
}
async function seedDemoEvents() {
  if (process.env.SEED_DEMO_DATA !== 'true') return;
  await Promise.all(demoCatalog.events.map(event => Event.updateOne(
    { seedKey: event.seedKey },
    { $setOnInsert: { ...event, date: new Date(`${event.date}T00:00:00.000Z`), currency: 'INR', booked: 0 } },
    { upsert: true }
  )));
}
async function startServer() {
  try {
    let mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gather';
    if (process.env.USE_MEMORY_DB === 'true') {
      const useWindowsX64 = process.platform === 'win32' && process.arch === 'arm64';
      memoryMongo = await MongoMemoryServer.create({
      binary: useWindowsX64 ? { arch: 'x64' } : {}
    });
      mongoUri = memoryMongo.getUri('gather');
      console.log('Using an ephemeral in-memory MongoDB. Data is cleared on restart.');
    }
    await mongoose.connect(mongoUri);
    await Promise.all([seedCategories(), seedConfiguredAdmin(), seedDemoEvents()]);
    app.listen(PORT, () => console.log(`Gather is ready at http://localhost:${PORT}`));
  } catch (err) {
    console.error('Gather startup failed:', err.message);
    process.exitCode = 1;
  }
}

if (require.main === module) startServer();
module.exports = { app, startServer };
