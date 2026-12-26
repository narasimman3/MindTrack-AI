import { getMoodById } from '@/constants/moods';
import api from '@/services/api';
import { toDateKey } from '@/utils/dateUtils';

function formatTimeLabel(timestamp) {
  if (!timestamp) return '';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function normalizeMoodId(rawMood) {
  if (!rawMood || typeof rawMood !== 'string') return 'neutral';
  const candidate = rawMood.trim().toLowerCase();
  const valid = ['happy', 'excited', 'calm', 'neutral', 'sad', 'anxious'];
  return valid.includes(candidate) ? candidate : 'neutral';
}

export function mapJournalFromServer(row) {
  const moodId = normalizeMoodId(row.mood);
  const moodMeta = getMoodById(moodId);
  const createdDate = row.created_at ? new Date(row.created_at) : new Date();
  const dateKey = Number.isNaN(createdDate.getTime())
    ? toDateKey(new Date())
    : toDateKey(createdDate);

  return {
    id: String(row.id),
    userId: row.user_id,
    title: row.title || '',
    content: row.content || '',
    mood: moodId,
    moodLabel: row.mood || moodMeta.label,
    dateKey,
    timeLabel: formatTimeLabel(row.created_at),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    aiSampleNote: `Sample note: ${moodMeta.shortTip} (AI analysis is not yet connected.)`,
  };
}

export async function fetchJournals({ page = 1, limit = 50 } = {}) {
  const response = await api.get('/journals', {
    params: { page, limit },
  });
  const list = Array.isArray(response.data?.journals) ? response.data.journals : [];
  return {
    journals: list.map(mapJournalFromServer),
    pagination: response.data?.pagination || null,
  };
}

export async function fetchJournalById(id) {
  const response = await api.get(`/journals/${id}`);
  return response.data?.journal ? mapJournalFromServer(response.data.journal) : null;
}

export async function createJournal({ title, content, mood }) {
  const moodMeta = getMoodById(normalizeMoodId(mood));
  const response = await api.post('/journals', {
    title: title.trim(),
    content: content.trim(),
    mood: mood ? moodMeta.label : null,
  });
  return mapJournalFromServer(response.data.journal);
}

export async function updateJournal(id, { title, content, mood }) {
  const moodMeta = getMoodById(normalizeMoodId(mood));
  const response = await api.put(`/journals/${id}`, {
    title: title.trim(),
    content: content.trim(),
    mood: mood ? moodMeta.label : null,
  });
  return mapJournalFromServer(response.data.journal);
}

export async function deleteJournal(id) {
  const response = await api.delete(`/journals/${id}`);
  return response.data;
}

export async function searchJournals(keyword) {
  const response = await api.get('/journals/search', {
    params: { q: keyword.trim() },
  });
  const list = Array.isArray(response.data?.journals) ? response.data.journals : [];
  return list.map(mapJournalFromServer);
}
