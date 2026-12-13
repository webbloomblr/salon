import { site } from './site.js';

export const limits = { name: 80, phone: 24, email: 254, address: 300, notes: 600, message: 1000, people: 10 };

export function todayInBangalore(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function clean(value) {
  return typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0B-\x1F\x7F]/g, '').trim()
    : '';
}

export function validateSchedule(date, slot) {
  const errors = {};
  const check = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + 'T00:00:00Z') : null;
  if (!check || !Number.isFinite(check.valueOf()) || check.toISOString().slice(0, 10) !== date || date < todayInBangalore()) {
    errors.date = 'Choose today or a future date in Bangalore.';
  }
  if (!site.slots.includes(slot)) errors.slot = 'Choose a time slot.';
  if (!errors.date && !errors.slot && new Date(date + 'T' + slot + ':00+05:30') <= new Date()) {
    errors.slot = 'This time has passed. Please choose another slot.';
  }
  return errors;
}

export function validateForm(kind, input) {
  const fields = kind === 'booking'
    ? ['name', 'phone', 'email', 'service', 'location', 'address', 'date', 'slot', 'notes']
    : ['name', 'phone', 'message'];
  const data = Object.fromEntries(fields.map((key) => [key, clean(input[key])]));
  const errors = {};
  if (data.name.length < 2 || data.name.length > limits.name) errors.name = 'Enter a name between 2 and 80 characters.';
  const phone = data.phone.replace(/[()\s.-]/g, '');
  if (data.phone.length > limits.phone || !/^(?:(?:\+91|91|0))?[6-9]\d{9}$/.test(phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  } else {
    data.phone = '+91' + phone.slice(-10);
  }
  if (kind === 'booking') {
    if (data.email && (data.email.length > limits.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))) errors.email = 'Enter a valid email address.';
    if (!site.services.some(({ id }) => id === data.service)) errors.service = 'Choose a service.';
    if (!site.locations.some(({ id }) => id === data.location)) errors.location = 'Choose a location type.';
    if (data.address.length < 8 || data.address.length > limits.address) errors.address = 'Enter a full address between 8 and 300 characters.';
    Object.assign(errors, validateSchedule(data.date, data.slot));
    const count = typeof input.people === 'number' ? input.people : /^\d+$/.test(clean(input.people)) ? Number(input.people) : 0;
    if (!Number.isInteger(count) || count < 1 || count > limits.people) errors.people = 'Enter between 1 and 10 people.';
    data.people = count;
    if (data.notes.length > limits.notes) errors.notes = 'Keep your notes under 600 characters.';
  } else if (data.message.length < 5 || data.message.length > limits.message) {
    errors.message = 'Enter a message between 5 and 1,000 characters.';
  }
  return { data, errors };
}
