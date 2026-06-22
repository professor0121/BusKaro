-- --- Clean Up (Optional) ---
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS seat_locks CASCADE;
DROP TABLE IF EXISTS schedules CASCADE;
DROP TABLE IF EXISTS buses CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- --- Users Table ---
CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  role VARCHAR(50) NOT NULL DEFAULT 'USER',
  name VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Buses Table ---
CREATE TABLE buses (
  id VARCHAR(255) PRIMARY KEY,
  number VARCHAR(50) NOT NULL UNIQUE,
  model VARCHAR(100),
  capacity INTEGER NOT NULL DEFAULT 40,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Schedules Table ---
CREATE TABLE schedules (
  id VARCHAR(255) PRIMARY KEY,
  bus_id VARCHAR(255) REFERENCES buses(id) ON DELETE CASCADE,
  route VARCHAR(255) NOT NULL,
  departure_time VARCHAR(100) NOT NULL,
  arrival_time VARCHAR(100),
  price DECIMAL(10, 2) NOT NULL,
  seats_left INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Seat Locks Table ---
CREATE TABLE seat_locks (
  id SERIAL PRIMARY KEY,
  schedule_id VARCHAR(255) REFERENCES schedules(id) ON DELETE CASCADE,
  seat_number VARCHAR(10) NOT NULL,
  locked_by VARCHAR(255) NOT NULL,
  locked_at TIMESTAMP WITH TIME ZONE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  UNIQUE(schedule_id, seat_number)
);

-- --- Bookings Table ---
CREATE TABLE bookings (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  schedule_id VARCHAR(255) REFERENCES schedules(id) ON DELETE CASCADE,
  seat_numbers TEXT[] NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Tickets Table ---
CREATE TABLE tickets (
  id VARCHAR(255) PRIMARY KEY,
  booking_id VARCHAR(255) REFERENCES bookings(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  seat_number VARCHAR(10) NOT NULL,
  schedule_id VARCHAR(255) REFERENCES schedules(id) ON DELETE CASCADE,
  qr_code_data TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Payments Table ---
CREATE TABLE payments (
  id VARCHAR(255) PRIMARY KEY,
  booking_id VARCHAR(255) REFERENCES bookings(id) ON DELETE CASCADE,
  user_id VARCHAR(255) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  method VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  transaction_id VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- --- Seed Mock Buses and Schedules ---
INSERT INTO buses (id, number, model, capacity) VALUES
('b-101', 'KA-01-F-2345', 'Scania Multi-Axle', 40),
('b-102', 'KA-03-A-9876', 'Volvo B11R', 40),
('b-103', 'MH-12-Q-5566', 'Mercedes-Benz SHD', 40),
('b-104', 'TN-07-S-4400', 'Leyland AC Sleeper', 40)
ON CONFLICT (id) DO NOTHING;

INSERT INTO schedules (id, bus_id, route, departure_time, arrival_time, price, seats_left) VALUES
('sch_chennai', 'b-101', 'Bangalore ➔ Chennai', '07:30 AM', '02:30 PM', 18.50, 22),
('sch_mumbai', 'b-102', 'Bangalore ➔ Mumbai', '09:00 PM', '11:00 AM', 35.00, 8),
('sch_pune', 'b-103', 'Mumbai ➔ Pune', '12:00 PM', '03:15 PM', 12.00, 34),
('sch_hyd', 'b-104', 'Chennai ➔ Hyderabad', '06:15 PM', '04:30 AM', 24.50, 15)
ON CONFLICT (id) DO NOTHING;
