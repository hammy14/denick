import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

const envPath = path.join(process.cwd(), '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && !key.startsWith('#')) {
    let value = valueParts.join('=').trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    envVars[key.trim()] = value;
  }
});

async function checkSchema() {
  const pool = mysql.createPool({
    host: envVars.DB_HOST,
    user: envVars.DB_USER,
    password: envVars.DB_PASSWORD,
    port: parseInt(envVars.DB_PORT),
    database: 'tex7275_ProjectTracker',
    charset: 'utf8mb4',
  });

  try {
    const connection = await pool.getConnection();
    const [columns] = await connection.query('DESCRIBE tasks');
    console.log('Columns in tasks table:');
    columns.forEach(c => console.log(`  - ${c.Field} (${c.Type})`));
    
    // Get a sample row
    const [rows] = await connection.query('SELECT * FROM tasks LIMIT 1');
    if (rows.length > 0) {
      console.log('\nSample row keys:', Object.keys(rows[0]));
    }
    
    connection.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkSchema();
