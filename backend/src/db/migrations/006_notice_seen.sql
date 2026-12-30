-- 006: remember when each user last opened the notice board (drives the unread count)

ALTER TABLE users ADD COLUMN IF NOT EXISTS notices_seen_at TIMESTAMPTZ;
