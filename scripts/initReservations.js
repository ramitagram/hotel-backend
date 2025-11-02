import { pool } from '../db/pool.js';

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'reservation_status') THEN
    CREATE TYPE reservation_status AS ENUM ('reservada','checkin','checkout','cancelada');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS reservations (
  id SERIAL PRIMARY KEY,
  room_id INT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  status reservation_status NOT NULL DEFAULT 'reservada',
  total NUMERIC(10,2) DEFAULT 0,
  paid BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP DEFAULT now(),
  CHECK (end_date > start_date)
);

CREATE INDEX IF NOT EXISTS idx_reservations_room_dates
  ON reservations (room_id, start_date, end_date);
`;

try {
  await pool.query(sql);
  console.log('✅ reservations OK');
} catch (e) {
  console.error('❌', e.message);
} finally {
  await pool.end();
}
