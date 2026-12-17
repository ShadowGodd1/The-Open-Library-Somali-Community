PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS works (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  filter TEXT NOT NULL,
  type TEXT NOT NULL,
  type_name TEXT NOT NULL,
  title TEXT NOT NULL,
  title_translation TEXT,
  date_created TEXT NOT NULL,
  date_published TEXT,
  place TEXT NOT NULL,
  languages TEXT NOT NULL DEFAULT '[]',
  language_codes TEXT NOT NULL DEFAULT '[]',
  scripts TEXT NOT NULL DEFAULT '[]',
  subjects TEXT NOT NULL DEFAULT '[]',
  genre TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  excerpt TEXT NOT NULL DEFAULT '',
  rights_status TEXT NOT NULL DEFAULT 'open_license',
  license TEXT,
  rights_holder TEXT NOT NULL DEFAULT '',
  access TEXT NOT NULL DEFAULT 'open',
  provenance TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  physical TEXT NOT NULL DEFAULT '',
  identifiers TEXT NOT NULL DEFAULT '[]',
  sensitivity TEXT NOT NULL DEFAULT 'Ma jiro',
  quality TEXT NOT NULL DEFAULT '{}',
  history TEXT NOT NULL DEFAULT '[]',
  pages TEXT,
  transcript TEXT,
  research_field TEXT,
  provider TEXT,
  source_url TEXT,
  download_url TEXT,
  thumbnail_url TEXT,
  text_url TEXT,
  audio_url TEXT,
  video_url TEXT,
  pdf_url TEXT,
  image_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS work_agents (
  work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  agent_id INTEGER NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  PRIMARY KEY (work_id, agent_id, role)
);

CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS work_subjects (
  work_id TEXT NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  PRIMARY KEY (work_id, subject_id)
);

CREATE TABLE IF NOT EXISTS collections (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  period TEXT NOT NULL DEFAULT '',
  languages TEXT NOT NULL DEFAULT '',
  rights TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS collection_items (
  collection_slug TEXT NOT NULL REFERENCES collections(slug) ON DELETE CASCADE,
  work_code TEXT NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (collection_slug, work_code)
);

CREATE TABLE IF NOT EXISTS vocab (
  vocabulary TEXT NOT NULL,
  code TEXT NOT NULL,
  label_so TEXT NOT NULL,
  label_en TEXT NOT NULL,
  PRIMARY KEY (vocabulary, code)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  identifier_hash TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  roles TEXT NOT NULL DEFAULT '["member"]',
  locale TEXT NOT NULL DEFAULT 'so',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  identifier_hash TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contributions (
  id TEXT PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  creator TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  file_path TEXT,
  file_size INTEGER NOT NULL DEFAULT 0,
  file_sha256 TEXT,
  file_mime TEXT,
  rights_choice TEXT NOT NULL DEFAULT '',
  consent TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'submitted',
  user_id TEXT,
  reviewer_id TEXT,
  decision_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reference TEXT UNIQUE NOT NULL,
  work_code TEXT NOT NULL,
  reason TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'open',
  user_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS saved_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_code TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, work_code)
);

CREATE TABLE IF NOT EXISTS reading_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_code TEXT NOT NULL,
  page INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, work_code)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_works_category ON works(category);
CREATE INDEX IF NOT EXISTS idx_works_filter ON works(filter);
CREATE INDEX IF NOT EXISTS idx_work_agents_work ON work_agents(work_id);
CREATE INDEX IF NOT EXISTS idx_contributions_state ON contributions(state);
CREATE INDEX IF NOT EXISTS idx_reports_state ON reports(state);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
