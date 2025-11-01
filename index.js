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
// Levantar servidor
// =====================
app.listen(PORT, () => {
  console.log(`Servidor corriendo exitosamente en el puerto ${PORT}`);
});
