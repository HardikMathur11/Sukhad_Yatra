-- Mock Indian Railway Reference Trains for Local Testing
CREATE TABLE IF NOT EXISTS mock_train_schedules (
  train_number VARCHAR(16) PRIMARY KEY,
  train_name VARCHAR(160) NOT NULL,
  leg_role VARCHAR(16) NOT NULL,
  from_station VARCHAR(160) NOT NULL,
  to_station VARCHAR(160) NOT NULL,
  connecting_station VARCHAR(160) NOT NULL,
  scheduled_time VARCHAR(8) NOT NULL,
  platform VARCHAR(40) NOT NULL
);

INSERT INTO mock_train_schedules (
  train_number, train_name, leg_role, from_station, to_station, connecting_station, scheduled_time, platform
) VALUES
  ('12002', 'Bhopal Shatabdi Express', 'TRAIN_A', 'Bhopal Jn (BPL)', 'New Delhi (NDLS)', 'New Delhi (NDLS)', '15:50', 'Platform 1'),
  ('12417', 'Prayagraj Express', 'TRAIN_A', 'Prayagraj Jn (PRYJ)', 'New Delhi (NDLS)', 'New Delhi (NDLS)', '07:00', 'Platform 5'),
  ('12301', 'Howrah Rajdhani Express', 'TRAIN_A', 'Howrah Jn (HWH)', 'New Delhi (NDLS)', 'New Delhi (NDLS)', '10:05', 'Platform 9'),
  ('12952', 'Mumbai Tejas Rajdhani', 'TRAIN_B', 'New Delhi (NDLS)', 'Mumbai Central (MMCT)', 'New Delhi (NDLS)', '16:55', 'Platform 3'),
  ('12424', 'Dibrugarh Rajdhani Express', 'TRAIN_B', 'New Delhi (NDLS)', 'Howrah Jn (HWH)', 'New Delhi (NDLS)', '16:20', 'Platform 14'),
  ('12015', 'Ajmer Shatabdi Express', 'TRAIN_B', 'New Delhi (NDLS)', 'Jaipur Jn (JP)', 'New Delhi (NDLS)', '08:20', 'Platform 1')
ON CONFLICT (train_number) DO NOTHING;
