const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  recordMood,
  getMoodHistory,
  getMoodStats,
  getMoodByDate,
  updateMood,
  deleteMood,
} = require('../controllers/moodController');

const router = express.Router();

// Protect every mood route with JWT authentication
router.use(authenticateToken);

// Note: /stats MUST be registered before /:date
router.get('/stats', getMoodStats);
router.post('/', recordMood);
router.get('/', getMoodHistory);
router.get('/:date', getMoodByDate);
router.put('/:date', updateMood);
router.delete('/:date', deleteMood);

module.exports = router;
