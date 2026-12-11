-- AskForms Stateless Pass-Through Engine Migration
-- Enforces Zero Form Submission Storage by dropping payload tables
-- and adding canonical config_json + non-PII aggregate counters on forms.

DROP TABLE IF EXISTS webhook_logs;
DROP TABLE IF EXISTS mail_logs;
DROP TABLE IF EXISTS submissions;

ALTER TABLE forms ADD COLUMN slug TEXT;
ALTER TABLE forms ADD COLUMN config_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE forms ADD COLUMN forwarded_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forms ADD COLUMN spam_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forms ADD COLUMN delivery_ok_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forms ADD COLUMN delivery_fail_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE forms ADD COLUMN last_forwarded_at TEXT;

UPDATE forms SET slug = id WHERE slug IS NULL OR slug = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_forms_slug ON forms(slug);
