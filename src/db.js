const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'nutriscan.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    meal_date TEXT NOT NULL,
    meal_type TEXT NOT NULL,
    title TEXT NOT NULL,
    provider_used TEXT NOT NULL,
    thumbnail_data_url TEXT,
    oil_level TEXT NOT NULL DEFAULT 'normal',
    total_calories REAL NOT NULL,
    total_protein REAL NOT NULL,
    total_carbs REAL NOT NULL,
    total_fat REAL NOT NULL,
    total_fiber REAL NOT NULL,
    items_json TEXT NOT NULL,
    notes TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(meal_date);
`);

const DEFAULT_SETTINGS = {
  gemini_api_key: process.env.GEMINI_API_KEY || '',
  gemini_model: 'gemini-3.5-flash-lite',
  daily_calorie_target: '2000',
  daily_protein_target: '110',
  daily_carbs_target: '250',
  daily_fat_target: '65'
};

const insertDefaultStmt = db.prepare(
  'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
);
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
  insertDefaultStmt.run(k, String(v));
}

// Migrasi otomatis model lama yang sudah tidak tersedia untuk pengguna baru
db.prepare(
  "UPDATE settings SET value = 'gemini-3.5-flash-lite' WHERE key = 'gemini_model' AND value IN ('gemini-2.5-flash', 'gemini-2.0-flash')"
).run();

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const result = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    result[row.key] = row.value;
  }
  if (!result.gemini_api_key && process.env.GEMINI_API_KEY) {
    result.gemini_api_key = process.env.GEMINI_API_KEY;
  }
  return result;
}

function getPublicSettings() {
  const s = getAllSettings();
  const rawKey = s.gemini_api_key || '';
  const hasKey = rawKey.trim().length > 0;
  const maskedKey = hasKey
    ? rawKey.length > 10
      ? `${rawKey.slice(0, 6)}...${rawKey.slice(-4)}`
      : '********'
    : '';
  return {
    has_gemini_api_key: hasKey,
    gemini_api_key_masked: maskedKey,
    gemini_model: s.gemini_model,
    daily_calorie_target: Number(s.daily_calorie_target) || 2000,
    daily_protein_target: Number(s.daily_protein_target) || 110,
    daily_carbs_target: Number(s.daily_carbs_target) || 250,
    daily_fat_target: Number(s.daily_fat_target) || 65
  };
}

function updateSettings(patch) {
  const upsert = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  );
  const allowed = [
    'gemini_api_key',
    'gemini_model',
    'daily_calorie_target',
    'daily_protein_target',
    'daily_carbs_target',
    'daily_fat_target'
  ];
  for (const key of allowed) {
    if (patch[key] !== undefined && patch[key] !== null) {
      if (key === 'gemini_api_key' && patch[key] === '__KEEP__') {
        continue;
      }
      upsert.run(key, String(patch[key]).trim());
    }
  }
  return getPublicSettings();
}

function saveMeal(meal) {
  const now = new Date().toISOString();
  const mealDate = meal.meal_date || now.slice(0, 10);
  const stmt = db.prepare(`
    INSERT INTO meals (
      created_at, meal_date, meal_type, title, provider_used,
      thumbnail_data_url, oil_level,
      total_calories, total_protein, total_carbs, total_fat, total_fiber,
      items_json, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const info = stmt.run(
    now,
    mealDate,
    meal.meal_type || 'Makan Siang',
    meal.title || 'Makanan',
    meal.provider_used || 'manual',
    meal.thumbnail_data_url || '',
    meal.oil_level || 'normal',
    Number(meal.total_calories) || 0,
    Number(meal.total_protein) || 0,
    Number(meal.total_carbs) || 0,
    Number(meal.total_fat) || 0,
    Number(meal.total_fiber) || 0,
    JSON.stringify(meal.items || []),
    meal.notes || ''
  );
  return getMealById(info.lastInsertRowid);
}

function getMealById(id) {
  const row = db.prepare('SELECT * FROM meals WHERE id = ?').get(Number(id));
  if (!row) return null;
  return {
    ...row,
    items: safeParseJson(row.items_json, [])
  };
}

function getMealsByDate(dateStr) {
  const rows = db
    .prepare('SELECT * FROM meals WHERE meal_date = ? ORDER BY id DESC')
    .all(dateStr);
  return rows.map((row) => ({
    ...row,
    items: safeParseJson(row.items_json, [])
  }));
}

function getRecentDatesSummary(limitDays = 7) {
  const rows = db
    .prepare(`
      SELECT
        meal_date,
        COUNT(*) as meal_count,
        ROUND(SUM(total_calories), 1) as calories,
        ROUND(SUM(total_protein), 1) as protein,
        ROUND(SUM(total_carbs), 1) as carbs,
        ROUND(SUM(total_fat), 1) as fat
      FROM meals
      GROUP BY meal_date
      ORDER BY meal_date DESC
      LIMIT ?
    `)
    .all(Number(limitDays));
  return rows;
}

function deleteMeal(id) {
  const info = db.prepare('DELETE FROM meals WHERE id = ?').run(Number(id));
  return info.changes > 0;
}

function safeParseJson(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

module.exports = {
  DB_PATH,
  getAllSettings,
  getPublicSettings,
  updateSettings,
  saveMeal,
  getMealById,
  getMealsByDate,
  getRecentDatesSummary,
  deleteMeal
};
