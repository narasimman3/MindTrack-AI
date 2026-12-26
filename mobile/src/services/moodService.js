import { getMoodById } from '@/constants/moods';
import api from '@/services/api';

function normalizeMoodId(rawMood) {
  if (!rawMood || typeof rawMood !== 'string') return 'neutral';
  const candidate = rawMood.trim().toLowerCase();
  const valid = ['happy', 'calm', 'neutral', 'sad', 'anxious', 'excited'];
  return valid.includes(candidate) ? candidate : 'neutral';
}

export function mapMoodFromServer(row) {
  const moodId = normalizeMoodId(row.mood);
  const meta = getMoodById(moodId);
  return {
    id: String(row.id),
    userId: row.user_id,
    mood: moodId,
    moodLabel: row.mood || meta.label,
    emoji: meta.emoji,
    dateKey: String(row.mood_date).slice(0, 10),
    note: row.note || '',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

export async function fetchMoodHistory({ page = 1, limit = 120 } = {}) {
  const response = await api.get('/moods', {
    params: { page, limit },
  });
  const list = Array.isArray(response.data?.moods) ? response.data.moods : [];
  return {
    moods: list.map(mapMoodFromServer),
    pagination: response.data?.pagination || null,
  };
}

export async function fetchMoodByDate(dateKey) {
  try {
    const response = await api.get(`/moods/${dateKey}`);
    return response.data?.mood ? mapMoodFromServer(response.data.mood) : null;
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function recordTodayMood({ mood, note }) {
  const meta = getMoodById(normalizeMoodId(mood));
  const response = await api.post('/moods', {
    mood: meta.label,
    note: note && note.trim() ? note.trim() : null,
  });
  return mapMoodFromServer(response.data.mood);
}

export async function updateMoodByDate(dateKey, { mood, note }) {
  const meta = getMoodById(normalizeMoodId(mood));
  const response = await api.put(`/moods/${dateKey}`, {
    mood: meta.label,
    note: note && note.trim() ? note.trim() : null,
  });
  return mapMoodFromServer(response.data.mood);
}

export async function deleteMoodByDate(dateKey) {
  const response = await api.delete(`/moods/${dateKey}`);
  return response.data;
}

export async function fetchMoodStats(period = 'week') {
  const resolved = period === 'month' ? 'month' : 'week';
  const response = await api.get('/moods/stats', {
    params: { period: resolved },
  });
  const data = response.data || {};
  return {
    period: data.period || resolved,
    startDate: data.startDate || null,
    endDate: data.endDate || null,
    totalRecords: Number(data.totalRecords || 0),
    mostFrequentMood: data.mostFrequentMood
      ? normalizeMoodId(data.mostFrequentMood)
      : null,
    distribution: Array.isArray(data.distribution)
      ? data.distribution.map((item) => ({
          mood: normalizeMoodId(item.mood),
          label: item.mood,
          count: Number(item.count || 0),
          percentage: Number(item.percentage || 0),
        }))
      : [],
    dailyRecords: Array.isArray(data.dailyRecords)
      ? data.dailyRecords.map(mapMoodFromServer)
      : [],
  };
}
