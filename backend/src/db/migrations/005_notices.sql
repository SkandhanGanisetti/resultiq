-- 005: notice board (posted by admins, read by every student)

CREATE TABLE IF NOT EXISTS notices (
  id         SERIAL PRIMARY KEY,
  title      VARCHAR(150) NOT NULL,
  message    TEXT         NOT NULL,
  category   VARCHAR(20)  NOT NULL DEFAULT 'general'
             CHECK (category IN ('general', 'result', 'exam', 'schedule', 'urgent')),
  is_pinned  BOOLEAN      NOT NULL DEFAULT FALSE,
  expires_on DATE,
  created_by INTEGER      REFERENCES users (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notices_order ON notices (is_pinned DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_notices_updated_at ON notices;
CREATE TRIGGER trg_notices_updated_at BEFORE UPDATE ON notices
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
