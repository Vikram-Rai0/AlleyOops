-- Apply once to an existing AlleyOops database before deploying the payment code.
ALTER TABLE bookings
  ADD COLUMN payment_method ENUM('cash', 'esewa') NOT NULL DEFAULT 'cash' AFTER status,
  ADD COLUMN payment_status ENUM(
    'unpaid',
    'pending',
    'paid',
    'failed',
    'cancelled',
    'expired',
    'review_required',
    'unknown'
  ) NOT NULL DEFAULT 'unknown' AFTER payment_method,
  ADD COLUMN total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER payment_status;

UPDATE bookings b
JOIN courts c ON c.id = b.court_id
SET b.total_amount = ROUND(c.hourly_rate * b.duration, 2)
WHERE b.total_amount = 0.00;

CREATE TABLE booking_payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id INT NOT NULL,
  transaction_uuid VARCHAR(36) DEFAULT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status ENUM(
    'unpaid',
    'pending',
    'paid',
    'failed',
    'cancelled',
    'expired',
    'review_required'
  ) NOT NULL,
  gateway_status VARCHAR(32) DEFAULT NULL,
  transaction_code VARCHAR(100) DEFAULT NULL,
  reference_id VARCHAR(100) DEFAULT NULL,
  expires_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_booking_payments_booking (booking_id),
  UNIQUE KEY uq_booking_payments_transaction (transaction_uuid),
  KEY idx_booking_payments_expiry (status, expires_at),
  CONSTRAINT fk_booking_payments_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
