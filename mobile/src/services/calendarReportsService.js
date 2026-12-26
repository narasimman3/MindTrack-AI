import api from '@/services/api';
import { mapJournalFromServer } from '@/services/journalService';
import { mapMoodFromServer } from '@/services/moodService';

export async function fetchCalendarMonth({ month, year }) {
  const response = await api.get('/calendar/month', {
    params: { month, year },
  });
  const data = response.data || {};
  const rawDays = data.days || {};
  const days = {};

  Object.entries(rawDays).forEach(([dateKey, value]) => {
    days[dateKey] = {
      date: dateKey,
      mood: value?.mood ? mapMoodFromServer(value.mood) : null,
      journals: Array.isArray(value?.journals)
        ? value.journals.map(mapJournalFromServer)
        : [],
    };
  });

  return {
    month: data.month,
    year: data.year,
    daysInMonth: data.daysInMonth,
    totals: data.totals || { journals: 0, moods: 0, activeDays: 0 },
    days,
  };
}

export async function fetchWeeklySqlReport() {
  const response = await api.get('/reports/weekly');
  return response.data;
}

export async function fetchMonthlySqlReport({ month, year }) {
  const response = await api.get('/reports/monthly', {
    params: { month, year },
  });
  return response.data;
}
