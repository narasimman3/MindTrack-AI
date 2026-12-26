const { pool } = require('../config/database');

const MAX_TITLE_LENGTH = 255;
const MAX_MOOD_LENGTH = 50;
const MAX_CONTENT_LENGTH = 60000;

function parsePositiveInt(raw) {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const parsed = Number.parseInt(raw.trim(), 10);
    if (parsed > 0) return parsed;
  }
  return null;
}

function normalizeMoodInput(rawMood) {
  if (rawMood === undefined || rawMood === null) return null;
  if (typeof rawMood !== 'string') return { error: 'Mood must be a string.' };
  const trimmed = rawMood.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_MOOD_LENGTH) {
    return { error: `Mood must be at most ${MAX_MOOD_LENGTH} characters.` };
  }
  return trimmed;
}

function sanitizeJournal(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    content: row.content,
    mood: row.mood,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function validateJournalPayload(body) {
  const rawTitle = typeof body?.title === 'string' ? body.title : '';
  const rawContent = typeof body?.content === 'string' ? body.content : '';
  const title = rawTitle.trim();
  const content = rawContent.trim();

  if (!title) {
    return { error: 'Journal title is required.' };
  }
  if (title.length > MAX_TITLE_LENGTH) {
    return { error: `Journal title must be at most ${MAX_TITLE_LENGTH} characters.` };
  }
  if (!content) {
    return { error: 'Journal content is required.' };
  }
  if (content.length > MAX_CONTENT_LENGTH) {
    return { error: 'Journal content is too long.' };
  }

  const moodResult = normalizeMoodInput(body?.mood);
  if (moodResult && typeof moodResult === 'object' && moodResult.error) {
    return { error: moodResult.error };
  }

  return { title, content, mood: moodResult };
}

function escapeLikePattern(str) {
  return str.replace(/[\\%_]/g, '\\$&');
}

// POST /api/journals
async function createJournal(req, res) {
  try {
    const userId = req.user.id;
    const validation = validateJournalPayload(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { title, content, mood } = validation;

    const [insertResult] = await pool.execute(
      'INSERT INTO journals (user_id, title, content, mood) VALUES (?, ?, ?, ?)',
      [userId, title, content, mood]
    );

    const [rows] = await pool.execute(
      'SELECT id, user_id, title, content, mood, created_at, updated_at FROM journals WHERE id = ? AND user_id = ? LIMIT 1',
      [insertResult.insertId, userId]
    );

    return res.status(201).json({
      success: true,
      message: 'Journal entry created successfully.',
      journal: sanitizeJournal(rows[0]),
    });
  } catch (err) {
    console.error('Create journal error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to create journal entry right now.',
    });
  }
}

// GET /api/journals?page=1&limit=50
async function getAllJournals(req, res) {
  try {
    const userId = req.user.id;
    const page = parsePositiveInt(req.query.page) || 1;
    const requestedLimit = parsePositiveInt(req.query.limit) || 50;
    const limit = Math.min(requestedLimit, 100);
    const offset = (page - 1) * limit;

    const [countRows] = await pool.execute(
      'SELECT COUNT(*) AS total FROM journals WHERE user_id = ?',
      [userId]
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    // Note: LIMIT/OFFSET integers are strictly validated positive integers above
    const [rows] = await pool.query(
      'SELECT id, user_id, title, content, mood, created_at, updated_at FROM journals WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
      [userId, limit, offset]
    );

    return res.status(200).json({
      success: true,
      journals: rows.map(sanitizeJournal),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Get journals error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load journal entries right now.',
    });
  }
}

// GET /api/journals/search?q=keyword
async function searchJournals(req, res) {
  try {
    const userId = req.user.id;
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (!rawQuery) {
      const [rows] = await pool.execute(
        'SELECT id, user_id, title, content, mood, created_at, updated_at FROM journals WHERE user_id = ? ORDER BY created_at DESC, id DESC',
        [userId]
      );
      return res.status(200).json({
        success: true,
        query: '',
        journals: rows.map(sanitizeJournal),
      });
    }

    const likePattern = `%${escapeLikePattern(rawQuery)}%`;
    const [rows] = await pool.execute(
      `SELECT id, user_id, title, content, mood, created_at, updated_at
       FROM journals
       WHERE user_id = ? AND (title LIKE ? ESCAPE '\\\\' OR content LIKE ? ESCAPE '\\\\')
       ORDER BY created_at DESC, id DESC`,
      [userId, likePattern, likePattern]
    );

    return res.status(200).json({
      success: true,
      query: rawQuery,
      journals: rows.map(sanitizeJournal),
    });
  } catch (err) {
    console.error('Search journals error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to search journal entries right now.',
    });
  }
}

// GET /api/journals/:id
async function getJournalById(req, res) {
  try {
    const userId = req.user.id;
    const journalId = parsePositiveInt(req.params.id);
    if (!journalId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid journal ID.',
      });
    }

    const [rows] = await pool.execute(
      'SELECT id, user_id, title, content, mood, created_at, updated_at FROM journals WHERE id = ? AND user_id = ? LIMIT 1',
      [journalId, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Journal entry not found.',
      });
    }

    return res.status(200).json({
      success: true,
      journal: sanitizeJournal(rows[0]),
    });
  } catch (err) {
    console.error('Get journal by id error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load journal entry right now.',
    });
  }
}

// PUT /api/journals/:id
async function updateJournal(req, res) {
  try {
    const userId = req.user.id;
    const journalId = parsePositiveInt(req.params.id);
    if (!journalId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid journal ID.',
      });
    }

    const validation = validateJournalPayload(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { title, content, mood } = validation;

    const [updateResult] = await pool.execute(
      `UPDATE journals
       SET title = ?, content = ?, mood = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [title, content, mood, journalId, userId]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Journal entry not found.',
      });
    }

    const [rows] = await pool.execute(
      'SELECT id, user_id, title, content, mood, created_at, updated_at FROM journals WHERE id = ? AND user_id = ? LIMIT 1',
      [journalId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Journal entry updated successfully.',
      journal: sanitizeJournal(rows[0]),
    });
  } catch (err) {
    console.error('Update journal error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to update journal entry right now.',
    });
  }
}

// DELETE /api/journals/:id
async function deleteJournal(req, res) {
  try {
    const userId = req.user.id;
    const journalId = parsePositiveInt(req.params.id);
    if (!journalId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid journal ID.',
      });
    }

    const [deleteResult] = await pool.execute(
      'DELETE FROM journals WHERE id = ? AND user_id = ?',
      [journalId, userId]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Journal entry not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Journal entry deleted successfully.',
      id: journalId,
    });
  } catch (err) {
    console.error('Delete journal error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to delete journal entry right now.',
    });
  }
}

module.exports = {
  createJournal,
  getAllJournals,
  searchJournals,
  getJournalById,
  updateJournal,
  deleteJournal,
};
