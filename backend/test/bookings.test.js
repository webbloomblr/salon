import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import { site } from '../../shared/site.js';

test('booking, concurrent slot reservation, owner changes and enquiries', { timeout: 20_000 }, async (t) => {
  const password = 'Temporary test password only';
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: new URL('../', import.meta.url),
    env: { ...process.env, PORT: '0', DATABASE_URL: ':memory:', ADMIN_PASSWORD: password, SMTP_HOST: '',
      CORS_ORIGINS: 'https://site.example', TRUST_PROXY_HOPS: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (output) => { stderr += output; });
  const exited = once(child, 'exit');
  t.after(async () => {
    child.kill();
    await exited;
  });
  const port = await new Promise((resolve, reject) => {
    let stdout = '';
    child.stdout.on('data', (output) => {
      stdout += output;
      const match = /listening on port (\d+)/.exec(stdout);
      if (match) resolve(match[1]);
    });
    exited.then(([code]) => reject(new Error('API stopped with code ' + code + ': ' + stderr)), reject);
  });
  const base = 'http://localhost:' + port + '/api';
  let token;
  const call = (path, method = 'GET', body, headers = {}) => fetch(base + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: 'Bearer ' + token }), ...headers },
    body: body && JSON.stringify(body),
  });

  const date = new Date(Date.now() + 72 * 60 * 60_000).toISOString().slice(0, 10);
  const [first, second] = site.slots;
  const enquiry = { name: 'Test Customer', phone: '9000000000', message: 'Test enquiry.' };
  const booking = { name: enquiry.name, phone: enquiry.phone, service: site.services[0].id, location: site.locations[0].id,
    address: 'Test address, Bangalore', date, slot: first, people: 1 };

  assert.equal((await call('/admin/bookings')).status, 401);
  assert.equal((await call('/bookings', 'POST', { ...booking, date: '2000-01-01' })).status, 422);
  assert.equal((await call('/contact', 'POST', enquiry, { Origin: 'https://blocked.example' })).status, 403);
  assert.equal((await call('/contact', 'POST', { ...enquiry, website: 'bot' })).status, 201);

  const attempts = await Promise.all([call('/bookings', 'POST', booking), call('/bookings', 'POST', booking)]);
  assert.deepEqual(attempts.map((response) => response.status).sort(), [201, 409]);
  const accepted = await attempts.find((response) => response.status === 201).json();
  assert.match(accepted.whatsapp, /^https:\/\/wa\.me\//);
  const occupied = await (await call('/availability?date=' + date)).json();
  assert.ok(!occupied.slots.includes(first));
  const existing = await (await call('/bookings', 'POST', { ...booking, slot: second })).json();

  assert.equal((await call('/contact', 'POST', enquiry, { Origin: 'https://site.example' })).status, 201);
  assert.equal((await call('/admin/login', 'POST', { password: 'wrong password' })).status, 401);
  const login = await call('/admin/login', 'POST', { password });
  assert.equal(login.status, 200);
  ({ token } = await login.json());
  assert.equal((await (await call('/admin/messages')).json()).items.length, 1);
  const endpoint = '/admin/bookings/' + accepted.id;
  assert.equal((await call(endpoint, 'PATCH', { action: 'confirm' })).status, 200);
  assert.equal((await call(endpoint, 'PATCH', { action: 'reschedule', date, slot: second })).status, 409);
  assert.equal((await call('/admin/bookings/' + existing.id, 'PATCH', { action: 'cancel' })).status, 200);
  assert.equal((await call(endpoint, 'PATCH', { action: 'reschedule', date, slot: second })).status, 200);
  const { items } = await (await call('/admin/bookings')).json();
  const moved = items.find(({ id }) => id === accepted.id);
  assert.equal(moved.status, 'pending');
  assert.equal(moved.slot, second);
  assert.match(moved.whatsapp, /^https:\/\/wa\.me\/919000000000\?/);
  assert.equal((await call('/bookings', 'POST', booking)).status, 201);
  assert.equal((await call('/admin/session', 'DELETE')).status, 204);
  assert.equal((await call('/admin/bookings')).status, 401);
});
