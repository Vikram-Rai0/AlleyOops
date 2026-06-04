-- Optional performance indexes (idempotent on MySQL 5.7+ / 8.x).
-- MySQL does not support CREATE INDEX IF NOT EXISTS — we check information_schema first.
-- Run once: mysql -u USER -p DATABASE < scripts/perf-indexes.sql

-- Courts: every active-court lookup filters status + deleted_at.
SET @exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'courts'
    AND index_name = 'idx_courts_active'
);
SET @sql := IF(@exists = 0,
  'CREATE INDEX idx_courts_active ON courts (status, deleted_at)',
  'SELECT ''idx_courts_active already exists'' AS note');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Notifications: list + unread badge filter/sort by read state and recency.
SET @exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'notifications'
    AND index_name = 'idx_notifications_unread_created'
);
SET @sql := IF(@exists = 0,
  'CREATE INDEX idx_notifications_unread_created ON notifications (is_read, created_at)',
  'SELECT ''idx_notifications_unread_created already exists'' AS note');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
