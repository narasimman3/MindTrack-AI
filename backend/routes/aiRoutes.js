const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const aiRateLimiter = require('../middleware/rateLimitMiddleware');
const {
  analyzeJournalHandler,
  summarizeJournalHandler,
  reflectionHandler,
  suggestionsHandler,
  weeklyReportHandler,
  monthlyReportHandler,
  emotionalPatternsHandler,
  topicAnalysisHandler,
  growthInsightsHandler,
  correlationHandler,
} = require('../controllers/aiController');

const router = express.Router();

// Protect all AI endpoints with JWT authentication + per-user rate limiting
router.use(authenticateToken);
router.use(aiRateLimiter);

// Phase 5: Single-journal AI endpoints
router.post('/analyze/:journalId', analyzeJournalHandler);
router.post('/summary/:journalId', summarizeJournalHandler);
router.post('/reflection/:journalId', reflectionHandler);
router.post('/suggestions/:journalId', suggestionsHandler);

// Phase 6: Advanced AI reports & personalised analytics
router.get('/reports/weekly', weeklyReportHandler);
router.get('/reports/monthly', monthlyReportHandler);
router.get('/analytics/emotions', emotionalPatternsHandler);
router.get('/analytics/topics', topicAnalysisHandler);
router.get('/analytics/growth', growthInsightsHandler);
router.get('/analytics/correlation', correlationHandler);

module.exports = router;
