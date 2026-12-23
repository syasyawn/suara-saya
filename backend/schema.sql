CREATE TABLE IF NOT EXISTS teachers (
  teacher_id      SERIAL PRIMARY KEY,
  teacher_name    VARCHAR(100) NOT NULL,
  pin_hash        TEXT NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until    TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS teachers_name_unique
  ON teachers (lower(teacher_name));

-- Existing teachers can add these details without changing their teacher ID.
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS email VARCHAR(254);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS school VARCHAR(140);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS recovery_hash TEXT;
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS session_version INT NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS teachers_email_unique
  ON teachers (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS students (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(120) NOT NULL,
  age             INT NOT NULL DEFAULT 7,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS picture_icons (
  id              VARCHAR(100) PRIMARY KEY,
  name            VARCHAR(140) NOT NULL,
  category        VARCHAR(100) NOT NULL,
  phrase          TEXT NOT NULL,
  image           TEXT,
  emoji           VARCHAR(16) DEFAULT '',
  is_custom       BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_history (
  id              VARCHAR(100) PRIMARY KEY,
  child_id        INT,
  child_name      VARCHAR(120) NOT NULL,
  icon_id         VARCHAR(100),
  phrase          TEXT NOT NULL,
  category_name   VARCHAR(100) NOT NULL,
  is_emergency    BOOLEAN NOT NULL DEFAULT FALSE,
  selected_at     TIMESTAMPTZ NOT NULL,
  sync_status     VARCHAR(32) NOT NULL DEFAULT 'synced'
);

CREATE TABLE IF NOT EXISTS emergency_alerts (
  id              VARCHAR(100) PRIMARY KEY,
  child_id        INT,
  child_name      VARCHAR(120) NOT NULL,
  message         TEXT NOT NULL,
  triggered_at    TIMESTAMPTZ NOT NULL,
  acknowledged    BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged_at TIMESTAMPTZ
);

-- New selections use one teacher-scoped log. Leave earlier tables and data intact.
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS history_key UUID NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS teachers_history_key ON teachers(history_key);

CREATE TABLE IF NOT EXISTS activities (
  teacher_id INTEGER NOT NULL REFERENCES teachers(teacher_id) ON DELETE CASCADE,
  activity_id UUID NOT NULL,
  session_id UUID NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  icon_id TEXT NOT NULL,
  category TEXT NOT NULL,
  phrase TEXT NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (teacher_id, activity_id)
);
CREATE INDEX IF NOT EXISTS activities_history ON activities(teacher_id, occurred_at DESC);

-- Profile IDs match the original IDs in activities, including the four numeric demo IDs.
-- A deleted row retains only its ID and revision to block stale device imports.
CREATE TABLE IF NOT EXISTS teacher_students (
  teacher_id INTEGER NOT NULL REFERENCES teachers(teacher_id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  name TEXT,
  age INTEGER,
  support TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (teacher_id, student_id)
);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS roster_started BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS activities_student_time ON activities(teacher_id, student_id, occurred_at DESC);

-- ID markers block late offline uploads, without retaining names, phrases or taps.
CREATE TABLE IF NOT EXISTS history_removals (
  teacher_id INTEGER NOT NULL REFERENCES teachers(teacher_id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('student','icon')),
  target_id TEXT NOT NULL,
  PRIMARY KEY (teacher_id,kind,target_id)
);
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS recovery_failures INTEGER NOT NULL DEFAULT 0;
