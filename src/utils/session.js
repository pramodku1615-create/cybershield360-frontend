// Browser session only. JWT claims are decoded for UX, not verified here.
export const SESSION_KEY = 'cybershield360.session.v1';
export const ROLES = ['ADMIN', 'USER', 'GUEST'];

export function decodeJwt(token) {
  try {
    const segments = token.split('.');
    if (segments.length !== 3 || !segments.every(Boolean)) return null;
    const base64 = segments[1].replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}
export function normalizeRole(input) {
  const values = Array.isArray(input) ? input : [input];
  const normalized = values.map(value => String(value?.authority ?? value?.name ?? value ?? '').toUpperCase().replace(/^ROLE_/, ''));
  return ROLES.find(role => normalized.includes(role)) ?? null;
}
export function dashboardPath(role) {
  return ROLES.includes(role) ? '/' + role.toLowerCase() + '/dashboard' : '/unauthorized';
}
export function makeSession(payload, now = Date.now()) {
  const token = payload?.token ?? payload?.accessToken ?? payload?.jwt;
  if (typeof token !== 'string') throw new Error('Login response does not contain a JWT.');
  const claims = decodeJwt(token);
  if (!claims || !Number.isFinite(claims.exp) || claims.exp * 1000 <= now) {
    throw new Error('The server returned an invalid or expired session token.');
  }
  const user = payload.user ?? payload;
  const claimRole = normalizeRole(claims.role ?? claims.roles ?? claims.authorities);
  const responseRole = normalizeRole(user.role ?? user.roles ?? payload.role ?? payload.roles);
  if (claimRole && responseRole && claimRole !== responseRole) throw new Error('Server role and token role do not match.');
  const role = claimRole ?? responseRole;
  if (!role) throw new Error('Login response does not contain a supported role (ADMIN, USER, GUEST).');
  return {
    token,
    expiresAt: claims.exp * 1000,
    user: {
      id: user.id ?? claims.sub ?? null,
      username: user.username ?? claims.preferred_username ?? claims.sub ?? '',
      fullName: user.fullName ?? user.name ?? claims.name ?? '',
      email: user.email ?? claims.email ?? '',
      role,
    },
  };
}
export function readSession() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    if (!stored) return null;
    return makeSession({ token: stored.token, user: stored.user });
  } catch {
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* storage unavailable */ }
    return null;
  }
}
export function saveSession(session) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
export function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* storage unavailable */ } }
