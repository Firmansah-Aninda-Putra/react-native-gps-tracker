-- Create the database
CREATE DATABASE IF NOT EXISTS madiun_siaga112;
USE madiun_siaga112;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ambulances table
CREATE TABLE IF NOT EXISTS ambulances (
  id VARCHAR(50) PRIMARY KEY,
  lat DECIMAL(10, 8) NOT NULL,
  lng DECIMAL(11, 8) NOT NULL,
  status ENUM('available', 'busy', 'maintenance') DEFAULT 'available',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Comments table
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
  name VARCHAR(50) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT INTO settings (name, value) VALUES ('gps_active', '0');

-- Insert sample users
INSERT INTO users (username, password, is_admin) VALUES 
('admin', 'admin123', TRUE),
('user1', 'user123', FALSE),
('user2', 'user123', FALSE);

-- Insert sample ambulances
INSERT INTO ambulances (id, lat, lng) VALUES 
('AMB001', -7.6298, 111.5239),
('AMB002', -7.6350, 111.5300),
('AMB003', -7.6200, 111.5150);

-- Insert sample comments
INSERT INTO comments (user_id, text) VALUES 
(2, 'Ambulance response was very quick!'),
(3, 'The service was excellent, thank you Madiun Siaga 112!');
