const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  createJournal,
  getAllJournals,
  searchJournals,
  getJournalById,
  updateJournal,
  deleteJournal,
} = require('../controllers/journalController');

const router = express.Router();

// Protect every journal endpoint with JWT authentication
router.use(authenticateToken);

// Note: /search MUST be declared before /:id
router.get('/search', searchJournals);
router.post('/', createJournal);
router.get('/', getAllJournals);
router.get('/:id', getJournalById);
router.put('/:id', updateJournal);
router.delete('/:id', deleteJournal);

module.exports = router;
