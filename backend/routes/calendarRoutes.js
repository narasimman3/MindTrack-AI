const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const { getCalendarMonth } = require('../controllers/calendarReportsController');

const router = express.Router();

router.use(authenticateToken);
router.get('/month', getCalendarMonth);

module.exports = router;
