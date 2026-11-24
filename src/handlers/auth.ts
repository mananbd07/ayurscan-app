import type { Context } from 'hono';
import type { Env, UserRecord, PrakritiType } from '../types';
import {
  hashPassword,
  verifyPassword,
  generateRandomToken,
  sha256Hex,
  setSessionCookie,
  clearSessionCookie,
  getAuthIdentity,
  getGuestSessionId
} from '../lib/auth';
import { recalculateAvatarState, getAvatarState } from '../lib/avatar';

export async function handleSignup(c: Context<{ Bindings: Env }>) {
  try {
    const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
    const body = JSON.parse(rawText) as {
      name: string;
      email: string;
      password: string;
      city?: string;
    };

    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const city = (body.city || 'Jaipur').trim();

    if (!name || !email || !password) {
      return c.json({ error: 'Name, email, and password are required' }, 400);
    }

    if (password.length < 6) {
      return c.json({ error: 'Password must be at least 6 characters' }, 400);
    }

    // Check if user already exists
    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
      .bind(email)
      .first();

    if (existing) {
      return c.json({ error: 'An account with this email already exists' }, 409);
    }

    const passwordHash = await hashPassword(password);
    const insertRes = await c.env.DB.prepare(
      `INSERT INTO users (name, email, password_hash, city, created_at)
       VALUES (?, ?, ?, ?, datetime('now'))`
    )
      .bind(name, email, passwordHash, city)
      .run();

    const userId = insertRes.meta.last_row_id;
    const guestId = getGuestSessionId(c);

    // Migrate existing guest meal_logs and avatar_state to new user
    if (guestId) {
      await c.env.DB.prepare(
        'UPDATE meal_logs SET user_id = ?, guest_session_id = NULL WHERE guest_session_id = ?'
      )
        .bind(userId, guestId)
        .run();

      await c.env.DB.prepare(
        'DELETE FROM avatar_state WHERE guest_session_id = ?'
      )
        .bind(guestId)
        .run();
    }

    // Create session token (30 days)
    const rawToken = generateRandomToken(32);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await c.env.DB.prepare(
      'INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'
    )
      .bind(tokenHash, userId, expiresAt)
      .run();

    setSessionCookie(c, rawToken);

    const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
      .bind(userId)
      .first<UserRecord>();

    const identity = { userId, user: user || null, guestSessionId: guestId, isGuest: false };
    const avatarState = await recalculateAvatarState(c.env.DB, identity);

    return c.json(
      {
        authenticated: true,
        user,
        avatar_state: avatarState
      },
      201
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Signup failed';
    return c.json({ error: msg }, 500);
  }
}

export async function handleLogin(c: Context<{ Bindings: Env }>) {
  try {
    const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
    const body = JSON.parse(rawText) as {
      email: string;
      password: string;
    };

    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return c.json({ error: 'Email and password are required' }, 400);
    }

    const user = await c.env.DB.prepare(
      'SELECT id, name, email, password_hash, prakriti_primary, prakriti_secondary, vata_score, pitta_score, kapha_score, daily_calorie_target, city, created_at FROM users WHERE email = ? LIMIT 1'
    )
      .bind(email)
      .first<UserRecord & { password_hash: string }>();

    if (!user) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    const rawToken = generateRandomToken(32);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    await c.env.DB.prepare(
      'INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)'
    )
      .bind(tokenHash, user.id, expiresAt)
      .run();

    setSessionCookie(c, rawToken);

    const { password_hash, ...safeUser } = user;
    const identity = { userId: user.id, user: safeUser, guestSessionId: '', isGuest: false };
    const avatarState = await getAvatarState(c.env.DB, identity);

    return c.json({
      authenticated: true,
      user: safeUser,
      avatar_state: avatarState
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Login failed';
    return c.json({ error: msg }, 500);
  }
}

export async function handleLogout(c: Context<{ Bindings: Env }>) {
  try {
    const cookies = c.req.header('cookie') || '';
    const match = cookies.match(/ayur_session=([^;]+)/);
    if (match && match[1]) {
      const tokenHash = await sha256Hex(match[1]);
      await c.env.DB.prepare('DELETE FROM user_sessions WHERE token_hash = ?')
        .bind(tokenHash)
        .run();
    }
    clearSessionCookie(c);
    return c.json({ ok: true, message: 'Logged out successfully' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Logout failed';
    return c.json({ error: msg }, 500);
  }
}

export async function handleGetMe(c: Context<{ Bindings: Env }>) {
  try {
    const identity = await getAuthIdentity(c);
    const avatarState = await getAvatarState(c.env.DB, identity);

    return c.json({
      authenticated: !identity.isGuest,
      user: identity.user,
      guest_id: identity.isGuest ? identity.guestSessionId : undefined,
      avatar_state: avatarState
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to retrieve profile';
    return c.json({ error: msg }, 500);
  }
}

export async function handlePrakritiQuiz(c: Context<{ Bindings: Env }>) {
  try {
    const rawText = (await c.req.text()).replace(/^\uFEFF/, '').trim();
    const body = JSON.parse(rawText) as {
      answers: ('vata' | 'pitta' | 'kapha')[];
      daily_calorie_target?: number;
      city?: string;
    };

    if (!body || !Array.isArray(body.answers) || body.answers.length === 0) {
      return c.json({ error: 'Prakriti quiz answers are required' }, 400);
    }

    let vataCount = 0;
    let pittaCount = 0;
    let kaphaCount = 0;

    for (const ans of body.answers) {
      if (ans === 'vata') vataCount++;
      else if (ans === 'pitta') pittaCount++;
      else if (ans === 'kapha') kaphaCount++;
    }

    const total = vataCount + pittaCount + kaphaCount || 1;
    const vataScore = Math.round((vataCount / total) * 100);
    const pittaScore = Math.round((pittaCount / total) * 100);
    const kaphaScore = Math.max(0, 100 - (vataScore + pittaScore));

    // Identify primary and secondary dosha
    const scores = [
      { dosha: 'vata' as PrakritiType, score: vataScore },
      { dosha: 'pitta' as PrakritiType, score: pittaScore },
      { dosha: 'kapha' as PrakritiType, score: kaphaScore }
    ].sort((a, b) => b.score - a.score);

    const primary = scores[0].dosha;
    const secondary = scores[1].score >= 30 ? scores[1].dosha : null;

    const identity = await getAuthIdentity(c);

    if (identity.userId) {
      await c.env.DB.prepare(
        `UPDATE users SET
          prakriti_primary = ?,
          prakriti_secondary = ?,
          vata_score = ?,
          pitta_score = ?,
          kapha_score = ?,
          daily_calorie_target = COALESCE(?, daily_calorie_target),
          city = COALESCE(?, city)
        WHERE id = ?`
      )
        .bind(
          primary,
          secondary,
          vataScore,
          pittaScore,
          kaphaScore,
          body.daily_calorie_target || null,
          body.city || null,
          identity.userId
        )
        .run();
    }

    const avatarState = await recalculateAvatarState(c.env.DB, identity);

    const updatedUser = identity.userId
      ? await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
          .bind(identity.userId)
          .first<UserRecord>()
      : {
          id: 0,
          name: 'Guest',
          email: '',
          prakriti_primary: primary,
          prakriti_secondary: secondary,
          vata_score: vataScore,
          pitta_score: pittaScore,
          kapha_score: kaphaScore,
          daily_calorie_target: body.daily_calorie_target || 2000,
          city: body.city || 'Jaipur',
          created_at: new Date().toISOString()
        };

    return c.json({
      authenticated: !identity.isGuest,
      user: updatedUser,
      avatar_state: avatarState
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Prakriti update failed';
    return c.json({ error: msg }, 500);
  }
}

export async function handleGetAvatar(c: Context<{ Bindings: Env }>) {
  try {
    const identity = await getAuthIdentity(c);
    const avatar = await getAvatarState(c.env.DB, identity);
    return c.json(avatar);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to fetch avatar state';
    return c.json({ error: msg }, 500);
  }
}
