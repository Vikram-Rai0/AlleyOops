-- Apply once to an existing AlleyOops database before deploying customer login.
CREATE TABLE customers (
  id INT NOT NULL AUTO_INCREMENT,
  phone CHAR(10) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customer_otp_challenges (
  phone CHAR(10) NOT NULL,
  code_hash CHAR(64) DEFAULT NULL,
  expires_at DATETIME DEFAULT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  last_sent_at DATETIME DEFAULT NULL,
  request_window_started_at DATETIME DEFAULT NULL,
  requests_in_window TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (phone),
  KEY idx_customer_otp_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE bookings
  MODIFY COLUMN email VARCHAR(100) NULL,
  ADD COLUMN customer_id INT NULL AFTER id,
  ADD KEY idx_bookings_customer_id (customer_id),
  ADD CONSTRAINT fk_bookings_customer
    FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL;
