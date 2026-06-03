const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

async function initDB() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'chantier_palmeraie',
    user: process.env.DB_USER || 'chantier_user',
    password: process.env.DB_PASSWORD,
  });

  try {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('✅ Base de données initialisée avec succès');
    console.log('👤 Compte admin: admin@palmeraie.ma / Admin@2024');
    console.log('⚠️  Changez le mot de passe admin immédiatement !');
  } catch (err) {
    console.error('❌ Erreur initialisation:', err.message);
  } finally {
    await pool.end();
  }
}

initDB();
