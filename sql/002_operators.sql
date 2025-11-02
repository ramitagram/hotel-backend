CREATE TYPE operator_role AS ENUM ('admin','operator');

CREATE TABLE IF NOT EXISTS operators (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role operator_role NOT NULL DEFAULT 'operator',
  is_active BOOLEAN NOT NULL DEFAULT true,
  -- futuro: password_hash TEXT
  created_at TIMESTAMP DEFAULT now()
);

-- Seeds opcionales
INSERT INTO operators (full_name, email, role)
VALUES
  ('Admin General','admin@hotel.test','admin'),
  ('Operador 1','op1@hotel.test','operator')
ON CONFLICT (email) DO NOTHING;
