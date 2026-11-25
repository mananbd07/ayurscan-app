import type { Context } from 'hono';
import type { Env, UserRecord, AuthIdentity } from '../types';

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const SESSION_COOKIE_NAME = 'ayur_session';
const GUEST_COOKIE_NAME = 'ayur_guest_id';

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    KEY_BYTES * 8
  );

  const hashArray = Array.from(new Uint8Array(derivedBits));
  const saltArray = Array.from(salt);
  const toHex = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join('');

  return `${toHex(saltArray)}:${toHex(hashArray)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [saltHex, hashHex] = parts;

  const salt = new Uint8Array(saltHex.match(/.{1,2}/g)?.map((byte) => parseInt(byte, 16)) || []);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    KEY_BYTES * 8
  );

  const derivedArray = Array.from(new Uint8Array(derivedBits));
  const derivedHex = derivedArray.map((x) => x.toString(16).padStart(2, '0')).join('');

  // Constant-time string equality check
  if (derivedHex.length !== hashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < derivedHex.length; i++) {
    diff |= derivedHex.charCodeAt(i) ^ hashHex.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder();
  const hashBuf = await crypto.subtle.digest('SHA-256', enc.encode(input));
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomToken(bytes = 32): string {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const cookies: Record<string, string> = {};
  cookieHeader.split(';').forEach((part) => {
    const [name, ...val] = part.trim().split('=');
    if (name && val.length > 0) {
      cookies[name] = decodeURIComponent(val.join('='));
    }
  });
  return cookies;
}

function getCookiePolicy(c: Context<{ Bindings: Env }>): string {
  const origin = c.req.header('origin') || '';
  const isCrossSiteMobile =
    origin === 'https://localhost' ||
    origin === 'capacitor://localhost' ||
    origin === 'ionic://localhost';
  const isHttps = c.req.url.startsWith('https://');
  if (isCrossSiteMobile && isHttps) {
    return 'SameSite=None; Secure';
  }
  return isHttps ? 'SameSite=Lax; Secure' : 'SameSite=Lax';
}

export function getGuestSessionId(c: Context<{ Bindings: Env }>): string {
  const headerGuest = c.req.header('x-guest-id');
  if (headerGuest && headerGuest.trim()) return headerGuest.trim();

  const cookies = parseCookies(c.req.header('cookie') || null);
  if (cookies[GUEST_COOKIE_NAME] && cookies[GUEST_COOKIE_NAME].trim()) {
    return cookies[GUEST_COOKIE_NAME].trim();
  }

  // Generate new guest ID and set cookie
  const newGuestId = `guest_${generateRandomToken(16)}`;
  const policy = getCookiePolicy(c);
  c.header(
    'Set-Cookie',
    `${GUEST_COOKIE_NAME}=${newGuestId}; Path=/; Max-Age=31536000; ${policy}`,
    { append: true }
  );
  return newGuestId;
}

export async function getAuthIdentity(c: Context<{ Bindings: Env }>): Promise<AuthIdentity> {
  const cookies = parseCookies(c.req.header('cookie') || null);
  const sessionToken = cookies[SESSION_COOKIE_NAME];
  const guestSessionId = getGuestSessionId(c);

  if (!sessionToken) {
    return {
      userId: null,
      user: null,
      guestSessionId,
      isGuest: true
    };
  }

  try {
    const tokenHash = await sha256Hex(sessionToken);
    const session = await c.env.DB.prepare(
      `SELECT s.user_id, u.*
       FROM user_sessions s
       JOIN users u ON s.user_id = u.id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')
       LIMIT 1`
    )
      .bind(tokenHash)
      .first<UserRecord & { user_id: number }>();

    if (session) {
      const { user_id, ...userData } = session;
      return {
        userId: user_id,
        user: userData as UserRecord,
        guestSessionId,
        isGuest: false
      };
    }
  } catch (err) {
    console.error('Session lookup error:', err);
  }

  return {
    userId: null,
    user: null,
    guestSessionId,
    isGuest: true
  };
}

export function setSessionCookie(c: Context<{ Bindings: Env }>, token: string): void {
  const maxAge = 30 * 24 * 60 * 60; // 30 days
  const policy = getCookiePolicy(c);
  c.header(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; ${policy}`,
    { append: true }
  );
}

export function clearSessionCookie(c: Context<{ Bindings: Env }>): void {
  const policy = getCookiePolicy(c);
  c.header(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; ${policy}`,
    { append: true }
  );
}
