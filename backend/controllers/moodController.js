const { pool } = require('../config/database');

const APPROVED_MOODS = {
  happy: 'Happy',
  calm: 'Calm',
  neutral: 'Neutral',
  sad: 'Sad',
  anxious: 'Anxious',
  excited: 'Excited',
};

const MAX_NOTE_LENGTH = 500;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getOffsetDateString(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return formatLocalDate(d);
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) return false;
  const [y, m, d] = value.trim().split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function parsePositiveInt(raw) {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const parsed = Number.parseInt(raw.trim(), 10);
    if (parsed > 0) return parsed;
  }
  return null;
}

function validateMoodInput(body) {
  const rawMood = typeof body?.mood === 'string' ? body.mood.trim().toLowerCase() : '';
  const canonicalMood = APPROVED_MOODS[rawMood];
  if (!canonicalMood) {
    return {
      error: 'Please select a valid mood (Happy, Calm, Neutral, Sad, Anxious, or Excited).',
    };
  }

  let note = null;
  if (body?.note !== undefined && body?.note !== null) {
    if (typeof body.note !== 'string') {
      return { error: 'Note must be text.' };
    }
    const trimmed = body.note.trim();
    if (trimmed.length > MAX_NOTE_LENGTH) {
      return { error: `Mood note must be at most ${MAX_NOTE_LENGTH} characters.` };
    }
    note = trimmed || null;
  }

  return { mood: canonicalMood, note };
}

function sanitizeMood(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    mood: row.mood,
    mood_date: row.mood_date,
    note: row.note,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// POST /api/moods — Record today's mood (prevents duplicate daily record)
async function recordMood(req, res) {
  try {
    const userId = req.user.id;
    const validation = validateMoodInput(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { mood, note } = validation;
    const today = formatLocalDate(new Date());

    // Prevent duplicate daily record
    const [existing] = await pool.execute(
      'SELECT id FROM moods WHERE user_id = ? AND mood_date = ? LIMIT 1',
      [userId, today]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_DAILY_MOOD',
        message: "You have already recorded today's mood. Please update it instead.",
      });
    }

    const [insertResult] = await pool.execute(
      'INSERT INTO moods (user_id, mood, mood_date, note) VALUES (?, ?, ?, ?)',
      [userId, mood, today, note]
    );

    const [rows] = await pool.execute(
      `SELECT id, user_id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note, created_at, updated_at
       FROM moods
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [insertResult.insertId, userId]
    );

    return res.status(201).json({
      success: true,
      message: "Today's mood saved successfully.",
      mood: sanitizeMood(rows[0]),
    });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_DAILY_MOOD',
        message: "You have already recorded today's mood. Please update it instead.",
      });
    }
    console.error('Record mood error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to save mood right now.',
    });
  }
}

// GET /api/moods?page=1&limit=60 — Mood history (newest first)
async function getMoodHistory(req, res) {
  try {
    const userId = req.user.id;
    const page = parsePositiveInt(req.query.page) || 1;
    const requestedLimit = parsePositiveInt(req.query.limit) || 60;
    const limit = Math.min(requestedLimit, 200);
    const offset = (page - 1) * limit;

    const [countRows] = await pool.execute(
      'SELECT COUNT(*) AS total FROM moods WHERE user_id = ?',
      [userId]
    );
    const total = Number(countRows[0]?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT id, user_id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note, created_at, updated_at
       FROM moods
       WHERE user_id = ?
       ORDER BY mood_date DESC, id DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    return res.status(200).json({
      success: true,
      moods: rows.map(sanitizeMood),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Get mood history error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load mood history right now.',
    });
  }
}

// GET /api/moods/stats?period=week|month
async function getMoodStats(req, res) {
  try {
    const userId = req.user.id;
    const requestedPeriod = typeof req.query.period === 'string' ? req.query.period.trim().toLowerCase() : 'week';
    const period = requestedPeriod === 'month' ? 'month' : 'week';
    const daysBack = period === 'month' ? -29 : -6;

    const startDate = getOffsetDateString(daysBack);
    const endDate = formatLocalDate(new Date());

    const [distRows] = await pool.execute(
      `SELECT mood, COUNT(*) AS count
       FROM moods
       WHERE user_id = ? AND mood_date BETWEEN ? AND ?
       GROUP BY mood
       ORDER BY count DESC, mood ASC`,
      [userId, startDate, endDate]
    );

    const [dailyRows] = await pool.execute(
      `SELECT id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note, created_at, updated_at
       FROM moods
       WHERE user_id = ? AND mood_date BETWEEN ? AND ?
       ORDER BY mood_date ASC`,
      [userId, startDate, endDate]
    );

    const totalRecords = distRows.reduce((sum, row) => sum + Number(row.count || 0), 0);
    const countMap = {};
    distRows.forEach((row) => {
      countMap[row.mood] = Number(row.count || 0);
    });

    const distribution = Object.values(APPROVED_MOODS)
      .map((moodName) => {
        const count = countMap[moodName] || 0;
        const percentage = totalRecords > 0 ? Math.round((count / totalRecords) * 100) : 0;
        return { mood: moodName, count, percentage };
      })
      .sort((a, b) => b.count - a.count);

    const mostFrequentMood = distRows.length > 0 ? distRows[0].mood : null;

    return res.status(200).json({
      success: true,
      period,
      startDate,
      endDate,
      totalRecords,
      mostFrequentMood,
      distribution,
      dailyRecords: dailyRows,
    });
  } catch (err) {
    console.error('Get mood stats error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to calculate mood statistics right now.',
    });
  }
}

// GET /api/moods/:date
async function getMoodByDate(req, res) {
  try {
    const userId = req.user.id;
    const dateParam = typeof req.params.date === 'string' ? req.params.date.trim() : '';

    if (!isValidDateString(dateParam)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Please use YYYY-MM-DD.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT id, user_id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note, created_at, updated_at
       FROM moods
       WHERE user_id = ? AND mood_date = ?
       LIMIT 1`,
      [userId, dateParam]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No mood record found for this date.',
      });
    }

    return res.status(200).json({
      success: true,
      mood: sanitizeMood(rows[0]),
    });
  } catch (err) {
    console.error('Get mood by date error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load mood record right now.',
    });
  }
}

// PUT /api/moods/:date
async function updateMood(req, res) {
  try {
    const userId = req.user.id;
    const dateParam = typeof req.params.date === 'string' ? req.params.date.trim() : '';

    if (!isValidDateString(dateParam)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Please use YYYY-MM-DD.',
      });
    }

    const validation = validateMoodInput(req.body);
    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { mood, note } = validation;

    const [updateResult] = await pool.execute(
      `UPDATE moods
       SET mood = ?, note = ?, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND mood_date = ?`,
      [mood, note, userId, dateParam]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'No mood record found for this date.',
      });
    }

    const [rows] = await pool.execute(
      `SELECT id, user_id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note, created_at, updated_at
       FROM moods
       WHERE user_id = ? AND mood_date = ?
       LIMIT 1`,
      [userId, dateParam]
    );

    return res.status(200).json({
      success: true,
      message: 'Mood updated successfully.',
      mood: sanitizeMood(rows[0]),
    });
  } catch (err) {
    console.error('Update mood error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to update mood right now.',
    });
  }
}

// DELETE /api/moods/:date
async function deleteMood(req, res) {
  try {
    const userId = req.user.id;
    const dateParam = typeof req.params.date === 'string' ? req.params.date.trim() : '';

    if (!isValidDateString(dateParam)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Please use YYYY-MM-DD.',
      });
    }

    const [deleteResult] = await pool.execute(
      'DELETE FROM moods WHERE user_id = ? AND mood_date = ?',
      [userId, dateParam]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'No mood record found for this date.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Mood record deleted successfully.',
      mood_date: dateParam,
    });
  } catch (err) {
    console.error('Delete mood error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to delete mood record right now.',
    });
  }
}

module.exports = {
  recordMood,
  getMoodHistory,
  getMoodStats,
  getMoodByDate,
  updateMood,
  deleteMood,
};
