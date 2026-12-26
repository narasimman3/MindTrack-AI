const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getWeeklySummaryReport,
  getMonthlySummaryReport,
} = require('../controllers/calendarReportsController');

const router = express.Router();

router.use(authenticateToken);
router.get('/weekly', getWeeklySummaryReport);
router.get('/monthly', getMonthlySummaryReport);

module.exports = router;
