const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { z } = require('zod');
const { query } = require('../config/db');
const { validateBody } = require('../middleware/validate');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

const loginSchema = z.object({ email: z.string().email(), password: z.string() });
const refreshSchema = z.object({ refreshToken: z.string() });

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, orgId: user.org_id, role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_TTL || '15m',
  });
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueRefreshToken(userId) {
  const raw = crypto.randomBytes(40).toString('hex');
  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '7 days')`,
    [userId, hashToken(raw)]
  );
  return raw;
}

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await query('SELECT * FROM users WHERE email=$1 AND is_active = true', [email]);
    const user = result.rows[0];
    const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
    if (!user || !valid) {
      throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect');
    }
    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);
    res.json({
      user: { id: user.id, org_id: user.org_id, email: user.email, name: user.name, role: user.role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', validateBody(refreshSchema), async (req, res, next) => {
  try {
    const hash = hashToken(req.body.refreshToken);
    const result = await query(
      `SELECT rt.*, u.org_id, u.role FROM refresh_tokens rt JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1 AND rt.revoked_at IS NULL AND rt.expires_at > now()`,
      [hash]
    );
    const record = result.rows[0];
    if (!record) throw new ApiError(401, 'invalid_refresh_token', 'Refresh token is invalid, expired, or revoked');
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE id=$1', [record.id]);
    const newRefreshToken = await issueRefreshToken(record.user_id);
    const accessToken = signAccessToken({ id: record.user_id, org_id: record.org_id, role: record.role });
    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', validateBody(refreshSchema), async (req, res, next) => {
  try {
    const hash = hashToken(req.body.refreshToken);
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash=$1 AND revoked_at IS NULL', [hash]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
