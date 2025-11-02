import { pool } from '../db/pool.js';

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'room_state') THEN
    CREATE TYPE room_state AS ENUM ('libre','ocupada','mantenimiento','cerrada');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  number INT UNIQUE NOT NULL,
  floor  INT NOT NULL,
  type   TEXT DEFAULT 'standard',
  state  room_state NOT NULL DEFAULT 'libre',
  notes  TEXT,
  created_at TIMESTAMP DEFAULT now()
);

INSERT INTO rooms (number, floor) VALUES
 (101,1),(102,1),(201,2),(202,2),(301,3),(302,3)
ON CONFLICT (number) DO NOTHING;
`;

try {
  await pool.query(sql);
  console.log('✅ Tabla rooms creada o ya existente');
} catch (err) {
  console.error('❌ Error:', err.message);
} finally {
  await pool.end();
}
