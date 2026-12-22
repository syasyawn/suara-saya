CREATE TABLE IF NOT EXISTS teachers (
  teacher_id      SERIAL PRIMARY KEY,
  teacher_name    VARCHAR(100) NOT NULL,
  pin_hash        TEXT NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until    TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS teachers_name_unique
  ON teachers (lower(teacher_name));
-- Keep tablet histories separate even across fresh installations of the server.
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
