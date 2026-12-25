-- Password-protected hidden pages. Existing users/resources/sessions are untouched.
CREATE TABLE IF NOT EXISTS hidden_pages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('draft','published')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_hidden_pages_status ON hidden_pages(status);

CREATE TABLE IF NOT EXISTS hidden_page_sessions (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES hidden_pages(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_hidden_page_sessions_page ON hidden_page_sessions(page_id);
CREATE INDEX IF NOT EXISTS idx_hidden_page_sessions_expiry ON hidden_page_sessions(expires_at);

CREATE TABLE IF NOT EXISTS hidden_page_attempts (
  page_id TEXT NOT NULL REFERENCES hidden_pages(id) ON DELETE CASCADE,
  ip_hash TEXT NOT NULL,
  failures INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  blocked_until TEXT,
  PRIMARY KEY(page_id, ip_hash)
);
