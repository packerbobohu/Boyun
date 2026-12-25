PRAGMA foreign_keys = ON;

-- Each resource can be attached to one password-protected page.
CREATE TABLE IF NOT EXISTS hidden_page_resources (
  hidden_page_id TEXT NOT NULL REFERENCES hidden_pages(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL UNIQUE REFERENCES resources(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(hidden_page_id, resource_id)
);
CREATE INDEX IF NOT EXISTS idx_hidden_page_resources_page
  ON hidden_page_resources(hidden_page_id, sort_order);
