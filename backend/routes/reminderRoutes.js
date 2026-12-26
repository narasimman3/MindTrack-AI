const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getReminderSettings,
  updateReminderSettings,
} = require('../controllers/reminderController');

const router = express.Router();

router.use(authenticateToken);
router.get('/settings', getReminderSettings);
router.put('/settings', updateReminderSettings);

module.exports = router;
