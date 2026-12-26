const express = require('express');
const { register, login, getProfile } = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

// Public routes (protected by brute-force rate limiter)
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);

// Protected route
router.get('/profile', authenticateToken, getProfile);

module.exports = router;
