const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;
const JWT_EXPIRES_IN = '7d';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return secret;
}

function signAuthToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
  );
}

function sanitizeUser(row) {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// POST /api/auth/register
async function register(req, res) {
  try {
    const rawName = typeof req.body?.full_name === 'string' ? req.body.full_name : '';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    const fullName = rawName.trim();
    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required.',
      });
    }

    if (fullName.length < 2 || fullName.length > 120) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be between 2 and 120 characters.',
      });
    }

    if (email.length > 191 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 6 and 128 characters.',
      });
    }

    // Check if email already exists
    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Hash password securely
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const [insertResult] = await pool.execute(
      'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
      [fullName, email, hashedPassword]
    );

    const [rows] = await pool.execute(
      'SELECT id, full_name, email, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [insertResult.insertId]
    );

    const user = sanitizeUser(rows[0]);
    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    console.error('Register error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to create account right now. Please try again.',
    });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const [rows] = await pool.execute(
      'SELECT id, full_name, email, password, created_at, updated_at FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const userRow = rows[0];
    const isMatch = await bcrypt.compare(password, userRow.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = sanitizeUser(userRow);
    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user,
    });
  } catch (err) {
    console.error('Login error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to log in right now. Please try again.',
    });
  }
}

// GET /api/auth/profile (protected)
async function getProfile(req, res) {
  try {
    const userId = req.user?.id;
    const [rows] = await pool.execute(
      'SELECT id, full_name, email, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(rows[0]),
    });
  } catch (err) {
    console.error('Profile error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load profile right now. Please try again.',
    });
  }
}

module.exports = {
  register,
  login,
  getProfile,
};
