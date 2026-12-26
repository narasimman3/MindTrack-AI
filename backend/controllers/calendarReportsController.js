const { pool } = require('../config/database');

const APPROVED_MOODS = ['Happy', 'Calm', 'Neutral', 'Sad', 'Anxious', 'Excited'];
const MOOD_SCORES = {
  Happy: 5,
  Excited: 5,
  Calm: 4,
  Neutral: 3,
  Sad: 2,
  Anxious: 1,
};

function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseMonthYear(query) {
  const now = new Date();
  const rawMonth = query?.month;
  const rawYear = query?.year;

  const month =
    rawMonth === undefined ? now.getMonth() + 1 : Number.parseInt(String(rawMonth), 10);
  const year =
    rawYear === undefined ? now.getFullYear() : Number.parseInt(String(rawYear), 10);

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    /[^\d]/.test(String(rawMonth ?? month).trim())
  ) {
    return { error: 'Invalid month. Please provide a value between 1 and 12.' };
  }

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100 ||
    /[^\d]/.test(String(rawYear ?? year).trim())
  ) {
    return { error: 'Invalid year. Please provide a value between 2000 and 2100.' };
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
  return { month, year, daysInMonth, startDate, endDate };
}

function buildMoodDistribution(moods) {
  const counts = {};
  moods.forEach((m) => {
    counts[m.mood] = (counts[m.mood] || 0) + 1;
  });

  const totalMoods = moods.length;
  const distribution = APPROVED_MOODS.map((moodName) => {
    const count = counts[moodName] || 0;
    return {
      mood: moodName,
      count,
      percentage: totalMoods > 0 ? Math.round((count / totalMoods) * 100) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  const mostFrequentMood =
    totalMoods > 0 && distribution[0].count > 0 ? distribution[0].mood : null;

  const scores = moods
    .map((m) => MOOD_SCORES[m.mood])
    .filter((s) => typeof s === 'number');
  const averageScore =
    scores.length > 0
      ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
      : null;

  return { totalMoods, mostFrequentMood, averageScore, distribution };
}

// GET /api/calendar/month?month=12&year=2026
async function getCalendarMonth(req, res) {
  try {
    const userId = req.user.id;
    const range = parseMonthYear(req.query);
    if (range.error) {
      return res.status(400).json({ success: false, message: range.error });
    }

    const startTs = `${range.startDate} 00:00:00`;
    const endTs = `${range.endDate} 23:59:59`;

    const [[journals], [moods]] = await Promise.all([
      pool.execute(
        `SELECT id, user_id, title, content, mood,
                DATE_FORMAT(created_at, '%Y-%m-%d') AS entry_date,
                created_at, updated_at
         FROM journals
         WHERE user_id = ? AND created_at BETWEEN ? AND ?
         ORDER BY created_at DESC, id DESC`,
        [userId, startTs, endTs]
      ),
      pool.execute(
        `SELECT id, user_id, mood,
                DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date,
                note, created_at, updated_at
         FROM moods
         WHERE user_id = ? AND mood_date BETWEEN ? AND ?
         ORDER BY mood_date ASC`,
        [userId, range.startDate, range.endDate]
      ),
    ]);

    const days = {};
    const seenJournalIds = new Set();

    moods.forEach((m) => {
      if (!days[m.mood_date]) {
        days[m.mood_date] = { date: m.mood_date, mood: null, journals: [] };
      }
      days[m.mood_date].mood = m;
    });

    journals.forEach((j) => {
      if (seenJournalIds.has(j.id)) return;
      seenJournalIds.add(j.id);
      if (!days[j.entry_date]) {
        days[j.entry_date] = { date: j.entry_date, mood: null, journals: [] };
      }
      days[j.entry_date].journals.push(j);
    });

    return res.status(200).json({
      success: true,
      month: range.month,
      year: range.year,
      daysInMonth: range.daysInMonth,
      startDate: range.startDate,
      endDate: range.endDate,
      totals: {
        journals: journals.length,
        moods: moods.length,
        activeDays: Object.keys(days).length,
      },
      days,
    });
  } catch (err) {
    console.error('Calendar month error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load calendar data right now.',
    });
  }
}

// GET /api/reports/weekly (real SQL metrics, zero AI duplication)
async function getWeeklySummaryReport(req, res) {
  try {
    const userId = req.user.id;
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);

    const startDate = formatLocalDate(start);
    const endDate = formatLocalDate(end);
    const startTs = `${startDate} 00:00:00`;
    const endTs = `${endDate} 23:59:59`;

    const [[journals], [moods]] = await Promise.all([
      pool.execute(
        `SELECT id, title, mood, DATE_FORMAT(created_at, '%Y-%m-%d') AS entry_date, created_at
         FROM journals
         WHERE user_id = ? AND created_at BETWEEN ? AND ?
         ORDER BY created_at DESC`,
        [userId, startTs, endTs]
      ),
      pool.execute(
        `SELECT id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note
         FROM moods
         WHERE user_id = ? AND mood_date BETWEEN ? AND ?
         ORDER BY mood_date ASC`,
        [userId, startDate, endDate]
      ),
    ]);

    const moodMap = {};
    moods.forEach((m) => {
      moodMap[m.mood_date] = m;
    });

    const journalCountByDate = {};
    journals.forEach((j) => {
      journalCountByDate[j.entry_date] = (journalCountByDate[j.entry_date] || 0) + 1;
    });

    const dailyActivity = [];
    let journalDays = 0;
    let activeDays = 0;
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = formatLocalDate(d);
      const jCount = journalCountByDate[key] || 0;
      const mRec = moodMap[key] || null;
      if (jCount > 0) journalDays += 1;
      if (jCount > 0 || mRec) activeDays += 1;
      dailyActivity.push({
        date: key,
        journalCount: jCount,
        mood: mRec ? mRec.mood : null,
        moodScore: mRec ? MOOD_SCORES[mRec.mood] || null : null,
      });
    }

    const moodStats = buildMoodDistribution(moods);
    const writingFrequencyPct = Math.round((journalDays / 7) * 100);

    return res.status(200).json({
      success: true,
      period: 'week',
      startDate,
      endDate,
      totalJournals: journals.length,
      totalMoods: moodStats.totalMoods,
      journalDays,
      activeDays,
      writingFrequencyPct,
      mostFrequentMood: moodStats.mostFrequentMood,
      averageMoodScore: moodStats.averageScore,
      moodDistribution: moodStats.distribution,
      dailyActivity,
      hasData: journals.length > 0 || moods.length > 0,
    });
  } catch (err) {
    console.error('Weekly report error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load weekly report right now.',
    });
  }
}

// GET /api/reports/monthly?month=12&year=2026 (real SQL metrics, zero AI duplication)
async function getMonthlySummaryReport(req, res) {
  try {
    const userId = req.user.id;
    const range = parseMonthYear(req.query);
    if (range.error) {
      return res.status(400).json({ success: false, message: range.error });
    }

    const prevMonth = range.month === 1 ? 12 : range.month - 1;
    const prevYear = range.month === 1 ? range.year - 1 : range.year;
    const prevDays = new Date(prevYear, prevMonth, 0).getDate();
    const prevStartTs = `${prevYear}-${String(prevMonth).padStart(2, '0')}-01 00:00:00`;
    const prevEndTs = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(prevDays).padStart(2, '0')} 23:59:59`;

    const startTs = `${range.startDate} 00:00:00`;
    const endTs = `${range.endDate} 23:59:59`;

    const [[journals], [moods], [prevJournalRows]] = await Promise.all([
      pool.execute(
        `SELECT id, title, mood, DATE_FORMAT(created_at, '%Y-%m-%d') AS entry_date, created_at
         FROM journals
         WHERE user_id = ? AND created_at BETWEEN ? AND ?
         ORDER BY created_at DESC`,
        [userId, startTs, endTs]
      ),
      pool.execute(
        `SELECT id, mood, DATE_FORMAT(mood_date, '%Y-%m-%d') AS mood_date, note
         FROM moods
         WHERE user_id = ? AND mood_date BETWEEN ? AND ?
         ORDER BY mood_date ASC`,
        [userId, range.startDate, range.endDate]
      ),
      pool.execute(
        'SELECT COUNT(*) AS total FROM journals WHERE user_id = ? AND created_at BETWEEN ? AND ?',
        [userId, prevStartTs, prevEndTs]
      ),
    ]);

    const prevMonthJournals = Number(prevJournalRows[0]?.total || 0);
    const journalDaySet = new Set(journals.map((j) => j.entry_date));
    const activeDaySet = new Set([
      ...journals.map((j) => j.entry_date),
      ...moods.map((m) => m.mood_date),
    ]);

    // Weekly breakdown within the selected calendar month
    const totalWeeks = Math.ceil(range.daysInMonth / 7);
    const weeklyBreakdown = [];
    for (let w = 0; w < totalWeeks; w += 1) {
      const dayStart = w * 7 + 1;
      const dayEnd = Math.min((w + 1) * 7, range.daysInMonth);
      const wJournals = journals.filter((j) => {
        const dayNum = Number(j.entry_date.slice(8, 10));
        return dayNum >= dayStart && dayNum <= dayEnd;
      });
      const wMoods = moods.filter((m) => {
        const dayNum = Number(m.mood_date.slice(8, 10));
        return dayNum >= dayStart && dayNum <= dayEnd;
      });
      const wScores = wMoods
        .map((m) => MOOD_SCORES[m.mood])
        .filter((s) => typeof s === 'number');
      const avgScore =
        wScores.length > 0
          ? Number((wScores.reduce((a, b) => a + b, 0) / wScores.length).toFixed(1))
          : null;

      weeklyBreakdown.push({
        label: `W${w + 1}`,
        rangeLabel: `${dayStart}–${dayEnd}`,
        journalCount: wJournals.length,
        moodCount: wMoods.length,
        averageMoodScore: avgScore,
      });
    }

    const moodStats = buildMoodDistribution(moods);
    const writingFrequencyPct = Math.round((journalDaySet.size / range.daysInMonth) * 100);
    const journalDelta = journals.length - prevMonthJournals;

    return res.status(200).json({
      success: true,
      period: 'month',
      month: range.month,
      year: range.year,
      daysInMonth: range.daysInMonth,
      startDate: range.startDate,
      endDate: range.endDate,
      totalJournals: journals.length,
      totalMoods: moodStats.totalMoods,
      journalDays: journalDaySet.size,
      activeDays: activeDaySet.size,
      writingFrequencyPct,
      mostFrequentMood: moodStats.mostFrequentMood,
      averageMoodScore: moodStats.averageScore,
      moodDistribution: moodStats.distribution,
      weeklyBreakdown,
      progressSummary: {
        previousMonthJournals: prevMonthJournals,
        journalDelta,
      },
      hasData: journals.length > 0 || moods.length > 0,
    });
  } catch (err) {
    console.error('Monthly report error:', err.code || err.name || 'UNKNOWN_ERROR');
    return res.status(500).json({
      success: false,
      message: 'Unable to load monthly report right now.',
    });
  }
}

module.exports = {
  getCalendarMonth,
  getWeeklySummaryReport,
  getMonthlySummaryReport,
};
