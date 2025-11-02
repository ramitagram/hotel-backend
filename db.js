import dotenv from 'dotenv'; //lee el .env
import pg from 'pg'; //libreria node postgresql
dotenv.config(); //var de entorno-carga

//clase pool
const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

export const query = (text, params)=> pool.query(text, params);