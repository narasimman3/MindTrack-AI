const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

const CREATE_USERS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(191) NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_JOURNALS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS journals (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    mood VARCHAR(50) NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_journals_user_id (user_id),
    INDEX idx_journals_created_at (created_at),
    INDEX idx_journals_user_created (user_id, created_at),
    CONSTRAINT fk_journals_user
      FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
      ON UPDATE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_MOODS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS moods (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    mood VARCHAR(50) NOT NULL,
    mood_date DATE NOT NULL,
    note VARCHAR(500) NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_moods_user_date (user_id, mood_date),
    INDEX idx_moods_mood_date (mood_date),
    CONSTRAINT fk_moods_user
      FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
      ON UPDATE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_REMINDER_SETTINGS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS reminder_settings (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    journal_reminder_enabled TINYINT(1) NOT NULL DEFAULT 0,
    journal_reminder_time VARCHAR(5) NOT NULL DEFAULT '20:30',
    mood_reminder_enabled TINYINT(1) NOT NULL DEFAULT 0,
    mood_reminder_time VARCHAR(5) NOT NULL DEFAULT '14:00',
    reminder_days JSON NOT NULL,
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_reminder_settings_user (user_id),
    CONSTRAINT fk_reminder_settings_user
      FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
      ON UPDATE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function initDatabase() {
  const connection = await pool.getConnection();
  try {
    await connection.query('SELECT 1');
    console.log('MySQL Connected Successfully!');
    await connection.query(CREATE_USERS_TABLE_SQL);
    await connection.query(CREATE_JOURNALS_TABLE_SQL);
    await connection.query(CREATE_MOODS_TABLE_SQL);
    await connection.query(CREATE_REMINDER_SETTINGS_TABLE_SQL);
    console.log('Database schema verified (users, journals, moods & reminder_settings tables ready).');
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  initDatabase,
};
