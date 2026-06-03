-- 0001 initial schema for launchship.com
-- Stores contact-form submissions (previously appended to a text file on the
-- Hostinger VPS). `payload` holds the full submitted form as JSON so no field
-- is ever lost; name/email/message are best-effort extracted columns.

CREATE TABLE IF NOT EXISTS contact_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT,
  email TEXT,
  message TEXT,
  payload TEXT NOT NULL,
  source_path TEXT,
  ip TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_contact_created_at ON contact_submissions (created_at);
