import { pool } from '../db/pool.js';

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'operator_role') THEN
    CREATE TYPE operator_role AS ENUM ('admin','operator');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS operators (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role operator_role NOT NULL DEFAULT 'operator',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP DEFAULT now()
);

INSERT INTO operators (full_name, email, role)
VALUES
  ('Admin General','admin@hotel.test','admin'),
  ('Operador 1','op1@hotel.test','operator')
ON CONFLICT (email) DO NOTHING;
`;

try {
  await pool.query(sql);
  console.log('✅ operators OK');
} catch (e) {
  console.error('❌', e.message);
} finally {
  await pool.end();
}