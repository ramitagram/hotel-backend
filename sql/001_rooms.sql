CREATE TYPE room_state AS ENUM ('libre','ocupada','mantenimiento','cerrada');

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  number INT UNIQUE NOT NULL,  -- 101, 102, 201, 202, 301, 302
  floor  INT NOT NULL,
  type   TEXT DEFAULT 'standard',
  state  room_state NOT NULL DEFAULT 'libre',
  notes  TEXT,
  created_at TIMESTAMP DEFAULT now()
);

INSERT INTO rooms (number, floor) VALUES
  (101,1),(102,1),(201,2),(202,2),(301,3),(302,3)
ON CONFLICT (number) DO NOTHING;