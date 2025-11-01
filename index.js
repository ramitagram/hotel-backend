import dotenv from 'dotenv'; // Dotenv nos permite leer nuestro archivo .env
import express from 'express'; // Express es el framework para construir el servidor
import { pool } from './db/pool.js';

// =====================
// Configuración inicial
// =====================
dotenv.config(); // Lee el archivo .env y carga las variables (DATABASE_URL)

const app = express(); // Creamos la aplicación Express
const PORT = process.env.PORT || 4000; // Define un puerto. Usará el del .env o 4000 por defecto.

// Middleware para poder leer JSON en req.body
app.use(express.json());

// =====================
// Rutas de prueba
// =====================
app.get('/', (req, res) => {
  res.send('¡El servidor del Hotel Hilton está funcionando!');
});

app.get('/db-test', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT NOW()');
    res.json({ ok: true, now: rows[0].now });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// =====================
// Rutas de Rooms (CRUD)
// =====================

// Listar todas las habitaciones
app.get('/api/rooms', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM rooms ORDER BY number');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Obtener una habitación por id
app.get('/api/rooms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('SELECT * FROM rooms WHERE id=$1', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'No encontrada' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Crear nueva habitación
app.post('/api/rooms', async (req, res) => {
  try {
    const { number, floor, type = 'standard', state = 'libre', notes = null } = req.body;
    if (!number || !floor) {
      return res.status(400).json({ error: 'number y floor son obligatorios' });
    }
    const q = `INSERT INTO rooms (number, floor, type, state, notes)
               VALUES ($1,$2,$3,$4,$5)
               RETURNING *`;
    const { rows } = await pool.query(q, [number, floor, type, state, notes]);
    res.status(201).json(rows[0]);
  } catch (e) {
    // error por unique constraint de number, etc.
    res.status(500).json({ error: e.message });
  }
});

// Actualizar (PUT) una habitación completa
app.put('/api/rooms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { number, floor, type, state, notes } = req.body;

    const q = `UPDATE rooms
               SET number = COALESCE($1, number),
                   floor  = COALESCE($2, floor),
                   type   = COALESCE($3, type),
                   state  = COALESCE($4, state),
                   notes  = COALESCE($5, notes)
               WHERE id=$6
               RETURNING *`;
    const { rows } = await pool.query(q, [number, floor, type, state, notes, id]);
    if (!rows[0]) return res.status(404).json({ error: 'No encontrada' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Cambiar solo el estado (PATCH)
app.patch('/api/rooms/:id/state', async (req, res) => {
  try {
    const { id } = req.params;
    const { state } = req.body; // 'libre' | 'ocupada' | 'mantenimiento' | 'cerrada'
    if (!state) return res.status(400).json({ error: 'state requerido' });

    const { rows } = await pool.query(
      'UPDATE rooms SET state=$1 WHERE id=$2 RETURNING *',
      [state, id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'No encontrada' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Eliminar habitación
app.delete('/api/rooms/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query('DELETE FROM rooms WHERE id=$1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'No encontrada' });
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// =====================
// CRUD Operators (Admin)
// =====================

// Listar
app.get('/api/operators', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, full_name, email, role, is_active, created_at FROM operators ORDER BY id'
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Obtener por id
app.get('/api/operators/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      'SELECT id, full_name, email, role, is_active, created_at FROM operators WHERE id=$1',
      [id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'No encontrado' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Crear
app.post('/api/operators', async (req, res) => {
  try {
    const { full_name, email, role = 'operator', is_active = true } = req.body;
    if (!full_name || !email) return res.status(400).json({ error: 'full_name y email son obligatorios' });

    const q = `INSERT INTO operators (full_name, email, role, is_active)
               VALUES ($1,$2,$3,$4) RETURNING id, full_name, email, role, is_active, created_at`;
    const { rows } = await pool.query(q, [full_name, email, role, is_active]);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Email ya registrado' });
    res.status(500).json({ error: e.message });
  }
});

// Actualizar
app.put('/api/operators/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, role, is_active } = req.body;

    const q = `UPDATE operators
               SET full_name = COALESCE($1, full_name),
                   email     = COALESCE($2, email),
                   role      = COALESCE($3, role),
                   is_active = COALESCE($4, is_active)
               WHERE id=$5
               RETURNING id, full_name, email, role, is_active, created_at`;
    const { rows } = await pool.query(q, [full_name, email, role, is_active, id]);
    if (!rows[0]) return res.status(404).json({ error: 'No encontrado' });
    res.json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Email ya registrado' });
    res.status(500).json({ error: e.message });
  }
});

// Eliminar
app.delete('/api/operators/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query('DELETE FROM operators WHERE id=$1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'No encontrado' });
    res.status(204).send();
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// =====================
// Reservations (Calendario + Pagos)
// =====================

// Listar (opcional ?from=YYYY-MM-DD&to=YYYY-MM-DD)
app.get('/api/reservations', async (req, res) => {
  try {
    const { from, to } = req.query;
    if (from && to) {
      const { rows } = await pool.query(
        `SELECT r.*, ro.number AS room_number, ro.floor
         FROM reservations r
         JOIN rooms ro ON ro.id = r.room_id
         WHERE r.start_date < $2 AND r.end_date > $1
         ORDER BY r.start_date`,
        [from, to]
      );
      return res.json(rows);
    }
    const { rows } = await pool.query(
      `SELECT r.*, ro.number AS room_number, ro.floor
       FROM reservations r
       JOIN rooms ro ON ro.id = r.room_id
       ORDER BY r.start_date DESC`
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Crear (valida solapamiento)
app.post('/api/reservations', async (req, res) => {
  try {
    const { room_id, client_name, start_date, end_date, total = 0, notes = null } = req.body;
    if (!room_id || !client_name || !start_date || !end_date) {
      return res.status(400).json({ error: 'room_id, client_name, start_date, end_date son obligatorios' });
    }

    const overlapQ = `
      SELECT 1 FROM reservations
      WHERE room_id = $1
        AND start_date < $3
        AND end_date   > $2
      LIMIT 1`;
    const overlap = await pool.query(overlapQ, [room_id, start_date, end_date]);
    if (overlap.rowCount) {
      return res.status(409).json({ error: 'Solapamiento: la habitación ya está reservada en ese rango' });
    }

    const q = `
      INSERT INTO reservations (room_id, client_name, start_date, end_date, total, notes)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING *`;
    const { rows } = await pool.query(q, [room_id, client_name, start_date, end_date, total, notes]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Cambiar status (reservada/checkin/checkout/cancelada)
app.patch('/api/reservations/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: 'status requerido' });

    const { rows } = await pool.query(
      'UPDATE reservations SET status=$1 WHERE id=$2 RETURNING *',
      [status, id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'No encontrada' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Marcar pago
app.patch('/api/reservations/:id/pay', async (req, res) => {
  try {
    const { id } = req.params;
    const { paid = true } = req.body;
    const { rows } = await pool.query(
      'UPDATE reservations SET paid=$1 WHERE id=$2 RETURNING *',
      [paid, id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'No encontrada' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Eliminar
app.delete('/api/reservations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query('DELETE FROM reservations WHERE id=$1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'No encontrada' });
    res.status(204).send();
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Reporte de pagos por rango
app.get('/api/reports/payments', async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) return res.status(400).json({ error: 'from y to requeridos' });

    const { rows } = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE paid)            AS cant_pagadas,
         COUNT(*) FILTER (WHERE NOT paid)        AS cant_pendientes,
         COALESCE(SUM(total) FILTER (WHERE paid),0)     AS total_cobrado,
         COALESCE(SUM(total) FILTER (WHERE NOT paid),0) AS total_pendiente
       FROM reservations
       WHERE start_date < $2 AND end_date > $1`,
      [from, to]
    );
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});



// =====================
// Levantar servidor
// =====================
app.listen(PORT, () => {
  console.log(`Servidor corriendo exitosamente en el puerto ${PORT}`);
});
