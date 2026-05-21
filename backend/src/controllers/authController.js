const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { validationResult } = require('express-validator');
const { generateTokens } = require('../middleware/auth');
const logger = require('../utils/logger');

// In-memory store for demo; replace with DB model in production
const users = new Map();

/**
 * POST /api/v1/auth/register
 */
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { firstName, lastName, email, password, role = 'tenant' } = req.body;

    // Check duplicate email
    const existingUser = [...users.values()].find(u => u.email === email);
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const userId = uuidv4();

    const user = {
      id: userId,
      firstName,
      lastName,
      email,
      password: hashedPassword,
      role,
      createdAt: new Date().toISOString(),
    };

    users.set(userId, user);

    const { accessToken, refreshToken } = generateTokens({
      id: userId,
      email,
      role,
    });

    logger.info(`New user registered: ${email} [${role}]`);

    res.status(201).json({
      message: 'Registration successful',
      user: { id: userId, firstName, lastName, email, role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/login
 */
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = [...users.values()].find(u => u.email === email);
    if (!user) {
      // Timing-safe: still run bcrypt to prevent user enumeration
      await bcrypt.compare(password, '$2b$12$invalidhashtopreventtimingattack');
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    logger.info(`User logged in: ${email}`);

    res.status(200).json({
      message: 'Login successful',
      user: { id: user.id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/refresh
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(401).json({ error: 'Refresh token required.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const { accessToken, refreshToken: newRefresh } = generateTokens({
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    });

    res.status(200).json({ accessToken, refreshToken: newRefresh });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Invalid or expired refresh token.' });
    }
    next(err);
  }
};

/**
 * POST /api/v1/auth/logout
 */
const logout = async (req, res) => {
  // In production, add the token to a Redis blacklist here
  logger.info(`User logged out: ${req.user.email}`);
  res.status(200).json({ message: 'Logged out successfully.' });
};

/**
 * GET /api/v1/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const user = users.get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const { password, ...userWithoutPassword } = user;
    res.status(200).json({ user: userWithoutPassword });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refreshToken, logout, getMe };
