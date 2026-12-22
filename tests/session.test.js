import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSession, decodeJwt, normalizeRole, dashboardPath } from '../src/utils/session.js';
const fake = claims => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify(claims)).toString('base64url'), 'test_signature'].join('.');
const now = 1_700_000_000_000;
const exp = now / 1000 + 3600;
test('token response creates a role-aware session', () => {
  const token = fake({ sub: 'student', exp, role: 'ROLE_USER' });
  const s = makeSession({ token, user: { username: 'student', role: 'USER' } }, now);
  assert.equal(s.user.role, 'USER'); assert.equal(s.user.username, 'student'); assert.equal(s.expiresAt, exp * 1000);
});
test('accessToken + role in response supported', () => {
  const s = makeSession({ accessToken: fake({ exp, sub: 'admin' }), role: 'ADMIN' }, now);
  assert.equal(s.user.role, 'ADMIN');
});
test('expired or malformed tokens are rejected', () => {
  assert.throws(() => makeSession({ token: fake({ exp: now / 1000 - 1, role: 'USER' }) }, now));
  assert.throws(() => makeSession({ token: 'random-token', role: 'USER' }, now));
  assert.equal(decodeJwt('garbage'), null);
});
test('mismatched and unsupported roles are rejected', () => {
  assert.throws(() => makeSession({ token: fake({ exp, role: 'USER' }), role: 'ADMIN' }, now));
  assert.throws(() => makeSession({ token: fake({ exp, role: 'UNKNOWN' }) }, now));
});
test('route mapping handles all roles', () => {
  assert.equal(normalizeRole([{ authority: 'ROLE_GUEST' }]), 'GUEST');
  assert.equal(dashboardPath('ADMIN'), '/admin/dashboard');
  assert.equal(dashboardPath('USER'), '/user/dashboard');
  assert.equal(dashboardPath('GUEST'), '/guest/dashboard');
  assert.equal(dashboardPath('UNKNOWN'), '/unauthorized');
});
