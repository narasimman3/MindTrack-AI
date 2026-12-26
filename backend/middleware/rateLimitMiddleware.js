// Reusable in-memory rate limiter factory for Express endpoints
function createRateLimiter({
  windowMs = 60 * 1000,
  max = 60,
  prefix = 'api',
  keyBy = 'ip', // 'user' | 'ip'
  message = 'Too many requests. Please try again shortly.',
} = {}) {
  const requestLog = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const id =
      keyBy === 'user' && req.user?.id
        ? `${prefix}:user:${req.user.id}`
        : `${prefix}:ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`;

    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (requestLog.get(id) || []).filter((ts) => ts > cutoff);

    if (recent.length >= max) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        message: message.replace('{seconds}', String(retryAfterSec)),
      });
    }

    recent.push(now);
    requestLog.set(id, recent);

    if (requestLog.size > 1000) {
      for (const [entryKey, timestamps] of requestLog.entries()) {
        const alive = timestamps.filter((ts) => ts > cutoff);
        if (alive.length === 0) requestLog.delete(entryKey);
        else requestLog.set(entryKey, alive);
      }
    }

    return next();
  };
}

// Per-user AI endpoint limiter (12 requests/minute)
const aiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 12,
  prefix: 'ai',
  keyBy: 'user',
  message: 'Too many AI requests. Please wait {seconds} seconds and try again.',
});

// Auth endpoint brute-force limiter (20 attempts per 15 min per IP)
const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  prefix: 'auth',
  keyBy: 'ip',
  message: 'Too many authentication attempts. Please wait {seconds} seconds and try again.',
});

// General API limiter (180 requests/minute per IP)
const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 180,
  prefix: 'api',
  keyBy: 'ip',
  message: 'Too many requests. Please slow down and try again in {seconds} seconds.',
});

// Preserve default export compatibility (Phase 5 aiRoutes) while exposing factory & presets
aiRateLimiter.createRateLimiter = createRateLimiter;
aiRateLimiter.aiRateLimiter = aiRateLimiter;
aiRateLimiter.authRateLimiter = authRateLimiter;
aiRateLimiter.apiRateLimiter = apiRateLimiter;

module.exports = aiRateLimiter;
