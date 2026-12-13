CREATE TABLE IF NOT EXISTS teachers (
  teacher_id      SERIAL PRIMARY KEY,
  teacher_name    VARCHAR(100) NOT NULL,
  pin_hash        TEXT NOT NULL,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until    TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS teachers_name_unique
  ON teachers (lower(teacher_name));