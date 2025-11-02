import dotenv from 'dotenv';
import express from 'express';
import { query } from './db.js';
import { nestRoomData } from './utils.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;

app.get('/api/rooms', async (req, res) => {
    try {
    // Usamos 'LEFT JOIN' por si una habitación no tiene imágenes, tarifas o servicios.
    // Usamos alias (r, i, t, s) para que sea más legible.
    const sqlQuery = `
        SELECT
        r.*,
        i.url AS image_url,
        t.tariff_id, t.name AS tariff_name, t.price AS tariff_price, t.benefits AS tariff_benefits,
        s.id AS service_id, s.name AS service_name, s.icon AS service_icon
        FROM rooms r
        LEFT JOIN images i ON r.room_id = i.room_id
        LEFT JOIN tariffs t ON r.room_id = t.room_id
        LEFT JOIN room_services rs ON r.room_id = rs.room_id
        LEFT JOIN services s ON rs.service_id = s.id
        ORDER BY r.room_id; -- Importante ordenar para que la función 'nest' funcione bien`;

    const result = await query(sqlQuery);

    // 3. Usamos nuestra función "ayudante" para re-ensamblar los datos
    const nestedRooms = nestRoomData(result.rows);

    // 4. Enviamos el JSON anidado que el frontend espera
    res.status(200).json(nestedRooms);

    } catch (err) {
        console.error('Error al obtener habitaciones:', err);
        res.status(500).json({ error: 'Error interno del servidor al obtener habitaciones' });
    }
});

// --- Ruta de prueba (la dejamos por ahora) ---
app.get('/', async (req, res) => {
    try {
        const result = await query('SELECT NOW()');
        res.send(`¡Conexión a Neon exitosa! La hora del servidor de BD es: ${result.rows[0].now}`);
    } catch (err) {
        console.error('Error al conectar a la BD:', err);
        res.status(500).send('Error al conectar con la base de datos');
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo exitosamente en el puerto ${PORT}`);
});