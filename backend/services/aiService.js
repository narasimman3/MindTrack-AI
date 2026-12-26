const { GoogleGenAI } = require('@google/genai');

const MAX_TITLE_CHARS = 255;
const MAX_CONTENT_CHARS = 6000;
const MAX_OUTPUT_TOKENS = 900;

class AIServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AIServiceError';
    this.status = status;
    this.code = code;
  }
}

const SYSTEM_INSTRUCTION = [
  'You are MindTrack AI, a warm, supportive, non-clinical personal journaling companion.',
  'Strict safety and tone guidelines:',
  '- Never diagnose mental health conditions or claim to identify any medical or psychological disorder.',
  '- Never invent facts, people, or events that are not stated in the user journal entry.',
  '- Avoid judgmental language and avoid presenting assumptions as facts.',
  '- Use simple, encouraging, grounded, and respectful language.',
  '- If the entry expresses heavy distress, grief, or feeling overwhelmed, gently remind the user that speaking with a trusted person or qualified professional can help.',
  '- Never claim to replace qualified medical or psychological advice.',
  '- Respond ONLY with a single valid JSON object matching the exact schema requested. Do not wrap in markdown code fences.',
].join('\n');

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || '').trim();

  if (!apiKey || apiKey === 'your_gemini_api_key') {
    throw new AIServiceError(
      503,
      'AI_NOT_CONFIGURED',
      'Gemini AI is not configured yet. Please set GEMINI_API_KEY in backend/.env.'
    );
  }

  if (!model || model === 'your_supported_model_name') {
    throw new AIServiceError(
      503,
      'AI_MODEL_NOT_CONFIGURED',
      'Gemini model is not configured. Please set GEMINI_MODEL in backend/.env.'
    );
  }

  return { apiKey, model };
}

function sanitizeInput({ title, content, mood }) {
  const cleanTitle = typeof title === 'string' ? title.trim().slice(0, MAX_TITLE_CHARS) : '';
  const cleanContent = typeof content === 'string' ? content.trim().slice(0, MAX_CONTENT_CHARS) : '';
  const cleanMood = typeof mood === 'string' && mood.trim() ? mood.trim().slice(0, 50) : 'Not recorded';

  if (!cleanContent) {
    throw new AIServiceError(
      400,
      'EMPTY_JOURNAL_CONTENT',
      'Journal content is empty and cannot be analysed.'
    );
  }

  return {
    title: cleanTitle || 'Untitled entry',
    content: cleanContent,
    mood: cleanMood,
  };
}

function buildJournalContext(input) {
  return [
    `Journal Title: ${input.title}`,
    `Recorded Mood: ${input.mood}`,
    'Journal Content:',
    input.content,
  ].join('\n');
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI returned an empty response. Please try again.'
    );
  }

  const trimmed = rawText.trim();
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Fall through
      }
    }
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI returned an unexpected format. Please try again.'
    );
  }
}

function ensureString(val, fallback = '') {
  return typeof val === 'string' ? val.trim() : fallback;
}

function ensureStringArray(val, maxItems = 4) {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

function mapGeminiError(err) {
  if (err instanceof AIServiceError) return err;

  const status = Number(err?.status || err?.statusCode || err?.response?.status || 0);
  const msg = String(err?.message || '').toLowerCase();

  if (status === 429 || msg.includes('rate limit') || msg.includes('quota') || msg.includes('resource_exhausted')) {
    return new AIServiceError(
      429,
      'AI_RATE_LIMITED',
      'AI service is temporarily busy. Please try again in a moment.'
    );
  }

  if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('api_key_invalid') || msg.includes('permission_denied')) {
    return new AIServiceError(
      502,
      'AI_INVALID_KEY',
      'Gemini API authentication failed. Please verify backend API configuration.'
    );
  }

  if (status === 404 || msg.includes('not found') || msg.includes('model')) {
    return new AIServiceError(
      502,
      'AI_MODEL_UNAVAILABLE',
      'Configured Gemini model is currently unavailable. Please check GEMINI_MODEL.'
    );
  }

  if (status === 503 || status === 504 || msg.includes('fetch') || msg.includes('network') || msg.includes('timeout')) {
    return new AIServiceError(
      503,
      'AI_UNAVAILABLE',
      'AI service is temporarily unavailable. Please try again later.'
    );
  }

  return new AIServiceError(
    502,
    'AI_ERROR',
    'Unable to generate AI insight right now. Please try again.'
  );
}

async function callGeminiJson(promptText, maxOutputTokens = MAX_OUTPUT_TOKENS) {
  const { apiKey, model } = getGeminiConfig();

  try {
    const client = new GoogleGenAI({ apiKey });
    const interaction = await client.interactions.create({
      model,
      system_instruction: SYSTEM_INSTRUCTION,
      input: promptText,
      store: false,
      generation_config: {
        temperature: 0.4,
        max_output_tokens: maxOutputTokens,
      },
    });

    const text = interaction?.output_text;
    return extractJsonObject(text);
  } catch (err) {
    // Do NOT log raw prompts, journal content, or API keys
    console.error('Gemini service error:', err?.status || err?.code || err?.name || 'ERROR');
    throw mapGeminiError(err);
  }
}

// Function 1: Full Journal Analysis
async function analyzeJournal(entry) {
  const clean = sanitizeInput(entry);
  const prompt = [
    'Analyse the following personal journal entry and return a JSON object with this exact shape:',
    '{',
    '  "summary": "1-2 concise sentences summarizing the entry without inventing facts",',
    '  "emotionalTone": "Short gentle label such as Positive, Calm, Reflective, Mixed, or Strained",',
    '  "themes": ["2 to 4 brief themes"],',
    '  "positiveObservations": ["1 to 3 supportive observations grounded in the text"],',
    '  "reflection": "2-3 warm, thoughtful, non-judgmental sentences",',
    '  "suggestions": ["2 to 3 gentle, realistic, practical suggestions"]',
    '}',
    '',
    buildJournalContext(clean),
  ].join('\n');

  const parsed = await callGeminiJson(prompt, 900);

  const summary = ensureString(parsed.summary);
  const emotionalTone = ensureString(parsed.emotionalTone);
  const themes = ensureStringArray(parsed.themes, 5);
  const positiveObservations = ensureStringArray(parsed.positiveObservations, 4);
  const reflection = ensureString(parsed.reflection);
  const suggestions = ensureStringArray(parsed.suggestions, 3);

  if (!emotionalTone || !reflection) {
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI response was incomplete. Please try again.'
    );
  }

  return {
    summary,
    emotionalTone,
    themes,
    positiveObservations,
    reflection,
    suggestions,
  };
}

// Function 2: Concise Journal Summary
async function summarizeJournal(entry) {
  const clean = sanitizeInput(entry);
  const prompt = [
    'Write a concise 1-2 sentence summary of this journal entry in simple language.',
    'Preserve the original meaning and do not invent events.',
    'Return ONLY a JSON object with this exact shape:',
    '{ "summary": "..." }',
    '',
    buildJournalContext(clean),
  ].join('\n');

  const parsed = await callGeminiJson(prompt, 300);
  const summary = ensureString(parsed.summary);

  if (!summary) {
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI did not return a valid summary. Please try again.'
    );
  }

  return { summary };
}

// Function 3: Personal Reflection
async function generateReflection(entry) {
  const clean = sanitizeInput(entry);
  const prompt = [
    'Write a friendly, supportive, non-judgmental personal reflection (2-4 sentences) for this journal entry.',
    'Encourage positive self-reflection without making unsupported assumptions or clinical diagnoses.',
    'Return ONLY a JSON object with this exact shape:',
    '{ "reflection": "..." }',
    '',
    buildJournalContext(clean),
  ].join('\n');

  const parsed = await callGeminiJson(prompt, 400);
  const reflection = ensureString(parsed.reflection);

  if (!reflection) {
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI did not return a valid reflection. Please try again.'
    );
  }

  return { reflection };
}

// Function 4: Personal Suggestions
async function generateSuggestions(entry) {
  const clean = sanitizeInput(entry);
  const prompt = [
    'Provide 2 to 3 gentle, realistic, encouraging suggestions based on this journal entry.',
    'Do not give medical or clinical advice.',
    'Return ONLY a JSON object with this exact shape:',
    '{ "suggestions": ["...", "...", "..."] }',
    '',
    buildJournalContext(clean),
  ].join('\n');

  const parsed = await callGeminiJson(prompt, 450);
  const suggestions = ensureStringArray(parsed.suggestions, 3);

  if (suggestions.length === 0) {
    throw new AIServiceError(
      502,
      'AI_INVALID_RESPONSE',
      'AI did not return valid suggestions. Please try again.'
    );
  }

  return { suggestions };
}

module.exports = {
  AIServiceError,
  callGeminiJson,
  ensureString,
  ensureStringArray,
  analyzeJournal,
  summarizeJournal,
  generateReflection,
  generateSuggestions,
};
