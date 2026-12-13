import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import { site, slotLabel, whatsappLink } from '../../shared/site.js';
import { validateForm, validateSchedule } from '../../shared/validation.js';
import { openStore } from './store.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const envFile = resolve(root, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', Number(env.TRUST_PROXY_HOPS || 0));
app.use(helmet());
const origins = new Set((env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173').split(',').map((origin) => origin.trim()));
app.use('/api', cors({ origin: (origin, callback) => callback(null, !origin || origins.has(origin)) }));

function limiter(limit, windowMs) {
  return rateLimit({ limit, windowMs, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many requests. Please try again later.' } });
}

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin && !origins.has(origin)) return res.status(403).json({ message: 'This origin is not allowed.' });
  }
  next();
});
app.use('/api', limiter(180, 15 * 60_000), express.json({ limit: '16kb' }));

const db = openStore(root, env.DATABASE_URL || 'backend/data/hills-boy-cut.sqlite');
const publicLimiter = limiter(18, 15 * 60_000);
const accepted = 'Your request is in. We’ll be in touch to confirm the appointment.';
const received = 'Thanks for your message. We’ll get back to you soon.';
const conflict = { message: 'That slot has already been booked. Please choose another.', errors: { slot: 'This slot is no longer available.' } };
const phone = env.WHATSAPP_NUMBER || site.whatsapp;

function getForm(req, res, kind) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'Please send the form as JSON.' });
    return null;
  }
  if (req.body.website) {
    res.status(201).json({ message: kind === 'booking' ? accepted : received });
    return null;
  }
  const { data, errors } = validateForm(kind, req.body);
  if (Object.keys(errors).length) {
    res.status(422).json({ message: 'Please check the highlighted fields.', errors });
    return null;
  }
  return data;
}

function bookingDetails(booking) {
  const service = site.services.find(({ id }) => id === booking.service)?.name || booking.service;
  const location = site.locations.find(({ id }) => id === booking.location)?.name || booking.location;
  return [
    'Booking #' + booking.id + ' — ' + booking.name,
    'Phone: ' + booking.phone,
    booking.email && 'Email: ' + booking.email,
    'Service: ' + service + ' (' + booking.people + ' people)',
    'When: ' + booking.date + ', ' + slotLabel(booking.slot) + ' IST',
    'Where: ' + location + ' — ' + booking.address,
    booking.notes && 'Notes: ' + booking.notes,
  ].filter(Boolean).join('\n');
}

function customerLink(booking) {
  const service = site.services.find(({ id }) => id === booking.service)?.name || booking.service;
  const details = service + ' on ' + booking.date + ' at ' + slotLabel(booking.slot) + ' IST';
  const message = booking.status === 'cancelled'
    ? 'Hi ' + booking.name + ', Hills Boy Cut here. Your booking #' + booking.id + ' for ' + details + ' has been cancelled.'
    : 'Hi ' + booking.name + ', Hills Boy Cut here. I’m confirming booking #' + booking.id + ' for ' + details + ' at ' + booking.address + '.';
  return whatsappLink(booking.phone, message);
}

const smtpReady = [env.SMTP_HOST, env.SMTP_USER, env.SMTP_PASS, env.SMTP_FROM, env.OWNER_EMAIL].every(Boolean);
const mailer = smtpReady ? nodemailer.createTransport({
  host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587),
  secure: env.SMTP_SECURE === 'true', requireTLS: env.SMTP_SECURE !== 'true',
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
}) : null;

// The booking itself is the durable outbox entry. Only one worker sends at a time.
let sending = false;
async function sendNotifications() {
  if (!mailer || sending) return;
  sending = true;
  try {
    const queue = db.prepare('SELECT * FROM bookings WHERE notification_pending = 1 AND notification_after <= ? ORDER BY id LIMIT 10').all(Date.now());
    for (const row of queue) {
      const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(row.id);
      if (booking.status === 'cancelled') {
        db.prepare('UPDATE bookings SET notification_pending = 0 WHERE id = ?').run(booking.id);
        continue;
      }
      try {
        await mailer.sendMail({ from: env.SMTP_FROM, to: env.OWNER_EMAIL, subject: 'Hills Boy Cut booking #' + booking.id,
          text: bookingDetails(booking) + '\n\nSend a confirmation on WhatsApp:\n' + customerLink(booking) });
        db.prepare('UPDATE bookings SET notification_pending = 0 WHERE id = ?').run(booking.id);
      } catch (error) {
        const delay = Math.min(60, 2 ** Math.min(booking.notification_attempts, 6)) * 60_000;
        db.prepare('UPDATE bookings SET notification_attempts = notification_attempts + 1, notification_after = ? WHERE id = ?').run(Date.now() + delay, booking.id);
        console.warn('Booking email deferred', booking.id, error.code || error.name);
      }
    }
  } catch (error) {
    console.error('Booking email queue unavailable', error.code || error.name);
  } finally {
    sending = false;
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/availability', (req, res) => {
  const date = typeof req.query.date === 'string' ? req.query.date : '';
  if (validateSchedule(date, site.slots[0]).date) return res.status(422).json({ message: 'Choose a valid date.' });
  const occupied = new Set(db.prepare("SELECT slot FROM bookings WHERE date = ? AND status != 'cancelled'").all(date).map(({ slot }) => slot));
  const slots = site.slots.filter((slot) => !occupied.has(slot) && !validateSchedule(date, slot).slot);
  res.json({ slots });
});

app.post('/api/bookings', publicLimiter, (req, res) => {
  const data = getForm(req, res, 'booking');
  if (!data) return;
  let id;
  try {
    ({ lastInsertRowid: id } = db.prepare(`
      INSERT INTO bookings (name, phone, email, service, location, address, date, slot, people, notes)
      VALUES (:name, :phone, :email, :service, :location, :address, :date, :slot, :people, :notes)
    `).run(data));
  } catch (error) {
    if (error.errcode === 2067) return res.status(409).json(conflict);
    throw error;
  }
  res.status(201).json({ id, message: accepted, whatsapp: whatsappLink(phone,
    'Hi Hills Boy Cut, I just requested booking #' + id + ' for ' + data.date + ' at ' + slotLabel(data.slot) + ' IST.') });
  void sendNotifications();
});

app.post('/api/contact', publicLimiter, (req, res) => {
  const data = getForm(req, res, 'contact');
  if (!data) return;
  db.prepare('INSERT INTO messages (name, phone, message) VALUES (:name, :phone, :message)').run(data);
  res.status(201).json({ message: received });
});

// Short-lived bearer sessions stay in memory on both server and browser.
const sessions = new Map();
const sessionDuration = 8 * 60 * 60_000;
const digest = (value) => createHash('sha256').update(value).digest();
const passwordHash = env.ADMIN_PASSWORD?.length >= 12 ? digest(env.ADMIN_PASSWORD) : null;
app.post('/api/admin/login', limiter(8, 15 * 60_000), (req, res) => {
  if (!passwordHash) return res.status(503).json({ message: 'The owner dashboard has not been configured.' });
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!timingSafeEqual(digest(password), passwordHash)) return res.status(401).json({ message: 'Incorrect password.' });
  const token = randomBytes(32).toString('base64url');
  sessions.set(digest(token).toString('hex'), Date.now() + sessionDuration);
  res.json({ token });
});

app.use('/api/admin', (req, res, next) => {
  const match = /^Bearer ([\w-]{43})$/.exec(req.get('authorization') || '');
  const key = match && digest(match[1]).toString('hex');
  if (!key || (sessions.get(key) || 0) <= Date.now()) {
    if (key) sessions.delete(key);
    return res.status(401).json({ message: 'Please sign in to continue.' });
  }
  req.sessionKey = key;
  next();
});
app.delete('/api/admin/session', (req, res) => {
  sessions.delete(req.sessionKey);
  res.sendStatus(204);
});

function page(req) {
  const value = Number(req.query.page);
  return Number.isSafeInteger(value) && value >= 1 && value <= 100_000 ? value : 1;
}

app.get('/api/admin/bookings', (req, res) => {
  const rows = db.prepare(`
    SELECT id, name, phone, email, service, location, address, date, slot, people, notes, status, created_at
    FROM bookings ORDER BY id DESC LIMIT 31 OFFSET ?
  `).all((page(req) - 1) * 30);
  res.json({ items: rows.slice(0, 30).map((row) => ({ ...row, whatsapp: customerLink(row) })), more: rows.length > 30 });
});
app.get('/api/admin/messages', (req, res) => {
  const rows = db.prepare('SELECT * FROM messages ORDER BY id DESC LIMIT 31 OFFSET ?').all((page(req) - 1) * 30);
  res.json({ items: rows.slice(0, 30), more: rows.length > 30 });
});

app.patch('/api/admin/bookings/:id', (req, res) => {
  const id = Number(req.params.id);
  const booking = Number.isSafeInteger(id) && db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status === 'cancelled') return res.status(409).json({ message: 'This booking has already been cancelled.' });
  const { action, date, slot } = req.body || {};
  if (action === 'reschedule') {
    const errors = validateSchedule(typeof date === 'string' ? date : '', typeof slot === 'string' ? slot : '');
    if (Object.keys(errors).length) return res.status(422).json({ message: Object.values(errors)[0], errors });
    try {
      db.prepare("UPDATE bookings SET date = ?, slot = ?, status = 'pending' WHERE id = ?").run(date, slot, id);
    } catch (error) {
      if (error.errcode === 2067) return res.status(409).json(conflict);
      throw error;
    }
  } else if (action === 'confirm' || action === 'cancel') {
    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(action === 'confirm' ? 'confirmed' : 'cancelled', id);
  } else {
    return res.status(400).json({ message: 'Choose a valid booking action.' });
  }
  res.json({ message: action === 'reschedule' ? 'Booking rescheduled and awaiting confirmation.' : 'Booking updated.' });
});

app.use('/api', (_req, res) => res.status(404).json({ message: 'Endpoint not found.' }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'This form is too large.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
  console.error('API request failed', error.code || error.name);
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

const server = app.listen(Number(env.PORT || 4000), () => {
  console.log('Hills Boy Cut API listening on port ' + server.address().port);
  if (!mailer) console.warn('SMTP is unconfigured. Booking emails will remain queued.');
  void sendNotifications();
});
setInterval(() => {
  for (const [key, expires] of sessions) if (expires <= Date.now()) sessions.delete(key);
  void sendNotifications();
}, 60_000).unref();
