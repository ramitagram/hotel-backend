import dotenv from 'dotenv'; // Dotenv nos permite leer nuestro archivo .env
import express from 'express'; // Express es el framework para construir el servidor

//Configuración inicial
dotenv.config(); // Lee el archivo .env y carga las variables (DATABASE_URL)

const app = express(); // Creamos la aplicación Express
const PORT = process.env.PORT || 4000; // Define un puerto. Usará el del .env o 4000 por defecto.

// 3. Nuestra primera ruta (Endpoint)
// Esto le dice al servidor: "Cuando alguien visite la ruta raíz ('/')...
// ...responde con un simple texto."
app.get('/', (req, res) => {
    res.send('¡El servidor del Hotel Hilton está funcionando!');
});

// 4. Poner el servidor a "escuchar"
// Esto enciende el servidor y lo deja esperando peticiones en el puerto que definimos.
app.listen(PORT, () => {
    console.log(`Servidor corriendo exitosamente en el puerto ${PORT}`);
});