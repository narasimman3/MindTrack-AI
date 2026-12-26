import api from '@/services/api';

const AI_TIMEOUT_MS = 35000;

// Phase 5: Single-journal AI endpoints
export async function analyzeJournalApi(journalId) {
  const response = await api.post(`/ai/analyze/${journalId}`, {}, { timeout: AI_TIMEOUT_MS });
  return response.data;
}

export async function generateSummaryApi(journalId) {
  const response = await api.post(`/ai/summary/${journalId}`, {}, { timeout: AI_TIMEOUT_MS });
  return response.data;
}

export async function generateReflectionApi(journalId) {
  const response = await api.post(`/ai/reflection/${journalId}`, {}, { timeout: AI_TIMEOUT_MS });
  return response.data;
}

export async function generateSuggestionsApi(journalId) {
  const response = await api.post(`/ai/suggestions/${journalId}`, {}, { timeout: AI_TIMEOUT_MS });
  return response.data;
}

// Phase 6: Advanced AI reports & personalised analytics
export async function fetchWeeklyReport({ refresh = false } = {}) {
  const response = await api.get('/ai/reports/weekly', {
    params: refresh ? { refresh: 'true' } : undefined,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}

export async function fetchMonthlyReport({ month, year, refresh = false }) {
  const params = { month, year };
  if (refresh) params.refresh = 'true';
  const response = await api.get('/ai/reports/monthly', {
    params,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}

export async function fetchEmotionalPatterns({ period = 'month', refresh = false } = {}) {
  const params = { period };
  if (refresh) params.refresh = 'true';
  const response = await api.get('/ai/analytics/emotions', {
    params,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}

export async function fetchTopicAnalysis({ period = 'month', refresh = false } = {}) {
  const params = { period };
  if (refresh) params.refresh = 'true';
  const response = await api.get('/ai/analytics/topics', {
    params,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}

export async function fetchGrowthInsights({ refresh = false } = {}) {
  const response = await api.get('/ai/analytics/growth', {
    params: refresh ? { refresh: 'true' } : undefined,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}

export async function fetchCorrelationAnalytics({ period = 'month', refresh = false } = {}) {
  const params = { period };
  if (refresh) params.refresh = 'true';
  const response = await api.get('/ai/analytics/correlation', {
    params,
    timeout: AI_TIMEOUT_MS,
  });
  return response.data?.data;
}
