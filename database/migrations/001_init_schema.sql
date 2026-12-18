-- Fog Mode Initial Schema (Reference / Local Development)

CREATE TABLE IF NOT EXISTS trips (
  id VARCHAR(64) PRIMARY KEY,
  label VARCHAR(255) NOT NULL,
  journey_date DATE NOT NULL,
  connecting_station VARCHAR(160) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  transfer_profile VARCHAR(32) NOT NULL,
  transfer_minutes INTEGER NOT NULL,
  winter_buffer_minutes INTEGER NOT NULL DEFAULT 15,
  safety_margin_minutes INTEGER NOT NULL DEFAULT 5,
  platform_walk_minutes INTEGER NOT NULL DEFAULT 5,
  footbridge_minutes INTEGER NOT NULL DEFAULT 5,
  ticket_relationship VARCHAR(24) NOT NULL DEFAULT 'SEPARATE',
  in_app_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  email_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  share_token VARCHAR(64) UNIQUE NOT NULL,
  protection_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trip_legs (
  id SERIAL PRIMARY KEY,
  trip_id VARCHAR(64) NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  leg_role VARCHAR(16) NOT NULL, -- TRAIN_A or TRAIN_B
  train_number VARCHAR(16) NOT NULL,
  train_name VARCHAR(160) NOT NULL,
  from_station VARCHAR(160) NOT NULL,
  to_station VARCHAR(160) NOT NULL,
  scheduled_time VARCHAR(8) NOT NULL,
  expected_delay_minutes INTEGER NOT NULL DEFAULT 0,
  platform VARCHAR(40),
  coach_position VARCHAR(16),
  running_status VARCHAR(24) NOT NULL DEFAULT 'ON_TIME'
);

CREATE TABLE IF NOT EXISTS alerts (
  id VARCHAR(64) PRIMARY KEY,
  trip_id VARCHAR(64) NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  status VARCHAR(24) NOT NULL,
  slack_minutes INTEGER NOT NULL,
  delay_minutes INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  reason TEXT NOT NULL,
  next_action TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
