import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { getTheme } from '@/constants/colors';
import { getMoodById } from '@/constants/moods';
import { setAuthTokenCache, setUnauthorizedHandler } from '@/services/api';
import { fetchProfile, loginUser, registerUser } from '@/services/authService';
import {
  createJournal,
  deleteJournal,
  fetchJournalById,
  fetchJournals,
  searchJournals,
  updateJournal,
} from '@/services/journalService';
import {
  deleteMoodByDate,
  fetchMoodHistory,
  fetchMoodStats,
  recordTodayMood,
  updateMoodByDate,
} from '@/services/moodService';
import {
  cancelAllReminders,
  getDeviceTimezone,
  syncReminderSchedules,
} from '@/services/notificationService';
import { fetchReminderSettings, saveReminderSettings } from '@/services/reminderService';
import { clearStoredToken, getStoredToken, setStoredToken } from '@/services/tokenStorage';
import { getOffsetDateKey, toDateKey } from '@/utils/dateUtils';

const AppContext = createContext(null);

const EMPTY_USER = {
  id: null,
  name: '',
  email: '',
  bio: '',
  joinedLabel: '',
};

function formatJoinedLabel(createdAt) {
  if (!createdAt) return 'MindTrack AI member';
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return 'MindTrack AI member';
  const formatted = d.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  return `Member since ${formatted}`;
}

function mapServerUser(serverUser, prevBio = '') {
  return {
    id: serverUser.id,
    name: serverUser.full_name || '',
    email: serverUser.email || '',
    bio: prevBio || 'Building calmer mornings, one honest page at a time.',
    createdAt: serverUser.created_at || null,
    updatedAt: serverUser.updated_at || null,
    joinedLabel: formatJoinedLabel(serverUser.created_at),
  };
}

export function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [authMessage, setAuthMessage] = useState(null);
  const [user, setUser] = useState(EMPTY_USER);

  // Backend-synced journals
  const [entries, setEntries] = useState([]);
  const [journalsLoading, setJournalsLoading] = useState(false);
  const [journalsError, setJournalsError] = useState(null);

  // Backend-synced moods & stats
  const [moodRecords, setMoodRecords] = useState([]);
  const [moodsLoading, setMoodsLoading] = useState(false);
  const [moodsError, setMoodsError] = useState(null);
  const [weeklyMoodStats, setWeeklyMoodStats] = useState(null);
  const [monthlyMoodStats, setMonthlyMoodStats] = useState(null);

  // Explicit Gemini AI consent & per-journal cached AI results (session-only)
  const [aiConsentGranted, setAiConsentGranted] = useState(false);
  const [aiResultsByJournalId, setAiResultsByJournalId] = useState({});

  // Backend-synced reminder settings & device schedules
  const [reminderSettings, setReminderSettings] = useState({
    journal_reminder_enabled: false,
    journal_reminder_time: '20:30',
    mood_reminder_enabled: false,
    mood_reminder_time: '14:00',
    reminder_days: [1, 2, 3, 4, 5, 6, 7],
    timezone: getDeviceTimezone(),
  });

  // Local UI state
  const [todayMood, setTodayMood] = useState('calm');
  const [themeMode, setThemeMode] = useState('light');
  const [notifications, setNotifications] = useState({
    dailyReminder: true,
    weeklyInsight: true,
    moodCheckIn: false,
  });
  const [privacy, setPrivacy] = useState({
    appLockPreview: false,
    localOnlyDemo: false,
    anonymousInsights: true,
  });

  const theme = useMemo(() => getTheme(themeMode), [themeMode]);

  const loadJournals = useCallback(async () => {
    setJournalsLoading(true);
    setJournalsError(null);
    try {
      const { journals } = await fetchJournals({ page: 1, limit: 100 });
      setEntries(journals);
      return journals;
    } catch (err) {
      setJournalsError(err?.message || 'Unable to load journal entries.');
      return [];
    } finally {
      setJournalsLoading(false);
    }
  }, []);

  const loadMoodData = useCallback(async () => {
    setMoodsLoading(true);
    setMoodsError(null);
    try {
      const [historyRes, weekStats, monthStats] = await Promise.all([
        fetchMoodHistory({ page: 1, limit: 120 }),
        fetchMoodStats('week'),
        fetchMoodStats('month'),
      ]);
      const list = historyRes.moods || [];
      setMoodRecords(list);
      setWeeklyMoodStats(weekStats);
      setMonthlyMoodStats(monthStats);

      const todayKey = toDateKey(new Date());
      const todayRec = list.find((m) => m.dateKey === todayKey);
      if (todayRec) {
        setTodayMood(todayRec.mood);
      }
      return list;
    } catch (err) {
      setMoodsError(err?.message || 'Unable to load mood data.');
      return [];
    } finally {
      setMoodsLoading(false);
    }
  }, []);

  const loadReminders = useCallback(async () => {
    try {
      const res = await fetchReminderSettings();
      if (res?.settings) {
        const currentTz = getDeviceTimezone();
        const synced = {
          ...res.settings,
          timezone: currentTz,
        };
        setReminderSettings(res.settings);
        await syncReminderSchedules(synced);
        return res.settings;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const saveReminders = useCallback(async (nextSettings) => {
    const res = await saveReminderSettings(nextSettings);
    const saved = res?.settings || nextSettings;
    setReminderSettings(saved);
    const scheduleResult = await syncReminderSchedules(saved);
    return { settings: saved, scheduleResult };
  }, []);

  const clearSessionData = useCallback(() => {
    setAuthTokenCache(null);
    setUser(EMPTY_USER);
    setEntries([]);
    setMoodRecords([]);
    setWeeklyMoodStats(null);
    setMonthlyMoodStats(null);
    setJournalsError(null);
    setMoodsError(null);
    setAiConsentGranted(false);
    setAiResultsByJournalId({});
    setReminderSettings({
      journal_reminder_enabled: false,
      journal_reminder_time: '20:30',
      mood_reminder_enabled: false,
      mood_reminder_time: '14:00',
      reminder_days: [1, 2, 3, 4, 5, 6, 7],
      timezone: getDeviceTimezone(),
    });
    setIsAuthenticated(false);
  }, []);

  const saveJournalAIResult = useCallback((journalId, patch) => {
    const key = String(journalId);
    setAiResultsByJournalId((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || {}),
        ...patch,
      },
    }));
  }, []);

  const handleForcedLogout = useCallback(
    (message) => {
      cancelAllReminders().catch(() => {});
      clearSessionData();
      setAuthMessage(message || null);
    },
    [clearSessionData]
  );

  // Register expired-token handler on Axios client
  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      handleForcedLogout(msg);
    });
    return () => setUnauthorizedHandler(null);
  }, [handleForcedLogout]);

  // Restore authentication state & load user journals + moods on startup
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const savedToken = await getStoredToken();
        if (!savedToken) {
          if (active) {
            clearSessionData();
          }
          return;
        }

        setAuthTokenCache(savedToken);
        const data = await fetchProfile();
        if (active && data?.user) {
          setUser(mapServerUser(data.user));
          setIsAuthenticated(true);
          setAuthMessage(null);
          await Promise.all([loadJournals(), loadMoodData(), loadReminders()]);
        }
      } catch (err) {
        if (active) {
          await clearStoredToken();
          clearSessionData();
          if (err?.status === 401) {
            setAuthMessage(err.message);
          }
        }
      } finally {
        if (active) {
          setIsAuthLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSessionData, loadJournals, loadMoodData]);

  const login = async ({ email, password }) => {
    setAuthMessage(null);
    const data = await loginUser({ email, password });
    if (!data?.token || !data?.user) {
      throw new Error('Unexpected response from server.');
    }
    await setStoredToken(data.token);
    setAuthTokenCache(data.token);
    setUser(mapServerUser(data.user));
    setIsAuthenticated(true);
    await Promise.all([loadJournals(), loadMoodData(), loadReminders()]);
    return data;
  };

  const register = async ({ fullName, email, password }) => {
    setAuthMessage(null);
    const data = await registerUser({ fullName, email, password });
    if (!data?.token || !data?.user) {
      throw new Error('Unexpected response from server.');
    }
    await setStoredToken(data.token);
    setAuthTokenCache(data.token);
    setUser(mapServerUser(data.user, 'Starting my MindTrack AI journaling journey.'));
    setIsAuthenticated(true);
    setEntries([]);
    setMoodRecords([]);
    await Promise.all([loadJournals(), loadMoodData(), loadReminders()]);
    return data;
  };

  const refreshProfile = async () => {
    const data = await fetchProfile();
    if (data?.user) {
      setUser((prev) => mapServerUser(data.user, prev.bio));
    }
    return data?.user || null;
  };

  const logout = async () => {
    await cancelAllReminders();
    await clearStoredToken();
    clearSessionData();
    setAuthMessage(null);
  };

  const updateProfile = ({ name, email, bio }) => {
    setUser((prev) => ({
      ...prev,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      bio: bio.trim(),
    }));
  };

  // Journal CRUD
  const addJournalEntry = async ({ title, content, mood }) => {
    const created = await createJournal({ title, content, mood });
    setEntries((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    return created;
  };

  const editJournalEntry = async (id, { title, content, mood }) => {
    const updated = await updateJournal(id, { title, content, mood });
    setEntries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    return updated;
  };

  const deleteJournalEntry = async (id) => {
    await deleteJournal(id);
    setEntries((prev) => prev.filter((item) => item.id !== String(id)));
  };

  const searchJournalEntries = useCallback(async (keyword) => {
    return searchJournals(keyword);
  }, []);

  const loadJournalById = useCallback(async (id) => {
    const fetched = await fetchJournalById(id);
    if (fetched) {
      setEntries((prev) => {
        const exists = prev.some((item) => item.id === fetched.id);
        return exists
          ? prev.map((item) => (item.id === fetched.id ? fetched : item))
          : [fetched, ...prev];
      });
    }
    return fetched;
  }, []);

  const getEntryById = (id) => entries.find((item) => item.id === String(id)) || null;

  // Mood CRUD
  const todayKey = toDateKey(new Date());
  const todayMoodRecord = useMemo(
    () => moodRecords.find((m) => m.dateKey === todayKey) || null,
    [moodRecords, todayKey]
  );

  const saveTodayMood = async ({ mood, note }) => {
    let saved;
    if (todayMoodRecord) {
      saved = await updateMoodByDate(todayKey, { mood, note });
    } else {
      try {
        saved = await recordTodayMood({ mood, note });
      } catch (err) {
        if (err?.code === 'DUPLICATE_DAILY_MOOD' || err?.status === 409) {
          saved = await updateMoodByDate(todayKey, { mood, note });
        } else {
          throw err;
        }
      }
    }
    setTodayMood(saved.mood);
    await loadMoodData();
    return saved;
  };

  const removeMoodByDate = async (dateKey) => {
    await deleteMoodByDate(dateKey);
    await loadMoodData();
  };

  const toggleNotification = (key) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const togglePrivacy = (key) => {
    setPrivacy((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Unified derived statistics using backend moodRecords first, journal fallback
  const stats = useMemo(() => {
    const sortedEntries = [...entries].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    const activeDateSet = new Set([
      ...entries.map((e) => e.dateKey),
      ...moodRecords.map((m) => m.dateKey),
    ]);

    let streak = 0;
    let cursor = 0;
    if (!activeDateSet.has(getOffsetDateKey(0)) && activeDateSet.has(getOffsetDateKey(-1))) {
      cursor = -1;
    }
    while (activeDateSet.has(getOffsetDateKey(cursor))) {
      streak += 1;
      cursor -= 1;
    }

    const moodSource = moodRecords.length > 0 ? moodRecords : entries;
    const counts = {};
    moodSource.forEach((item) => {
      counts[item.mood] = (counts[item.mood] || 0) + 1;
    });

    let dominantMood = todayMoodRecord?.mood || todayMood || 'calm';
    let highest = 0;
    Object.entries(counts).forEach(([moodId, count]) => {
      if (count > highest) {
        highest = count;
        dominantMood = moodId;
      }
    });

    const positiveCount = moodSource.filter((item) =>
      ['happy', 'excited', 'calm'].includes(item.mood)
    ).length;
    const positiveRatio = moodSource.length
      ? Math.round((positiveCount / moodSource.length) * 100)
      : 0;

    // Weekly 7-day data (recorded moods prioritized)
    const moodByDate = {};
    moodRecords.forEach((m) => {
      moodByDate[m.dateKey] = m;
    });

    const weekly = [];
    for (let i = -6; i <= 0; i += 1) {
      const key = getOffsetDateKey(i);
      const dayMoodRec = moodByDate[key];
      const dayEntries = entries.filter((e) => e.dateKey === key);
      const primaryMood = dayMoodRec?.mood || dayEntries[0]?.mood || null;
      const moodMeta = primaryMood ? getMoodById(primaryMood) : null;
      weekly.push({
        dateKey: key,
        isToday: i === 0,
        count: dayEntries.length,
        hasMoodRecord: Boolean(dayMoodRec),
        mood: primaryMood,
        score: moodMeta ? moodMeta.score : 0,
        color: moodMeta ? moodMeta.color : null,
      });
    }

    return {
      totalEntries: entries.length,
      totalMoods: moodRecords.length,
      streak,
      dominantMood,
      positiveRatio,
      moodCounts: counts,
      weekly,
      recentEntries: sortedEntries.slice(0, 3),
    };
  }, [entries, moodRecords, todayMood, todayMoodRecord]);

  const value = {
    isAuthenticated,
    isAuthLoading,
    authMessage,
    clearAuthMessage: () => setAuthMessage(null),
    user,
    entries,
    journalsLoading,
    journalsError,
    refreshJournals: loadJournals,
    searchJournalEntries,
    loadJournalById,
    moodRecords,
    moodsLoading,
    moodsError,
    weeklyMoodStats,
    monthlyMoodStats,
    todayMoodRecord,
    refreshMoodData: loadMoodData,
    saveTodayMood,
    removeMoodByDate,
    aiConsentGranted,
    setAiConsentGranted,
    aiResultsByJournalId,
    saveJournalAIResult,
    reminderSettings,
    refreshReminders: loadReminders,
    saveReminders,
    todayMood,
    setTodayMood,
    themeMode,
    setThemeMode,
    theme,
    notifications,
    toggleNotification,
    privacy,
    togglePrivacy,
    stats,
    login,
    register,
    logout,
    refreshProfile,
    updateProfile,
    addJournalEntry,
    editJournalEntry,
    deleteJournalEntry,
    getEntryById,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
