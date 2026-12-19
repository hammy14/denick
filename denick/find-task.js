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

async function findTask() {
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
    
    // Find tasks for project 52
    const [tasks] = await connection.query(
      'SELECT id, title, status, phase FROM tasks WHERE project_id = 52 ORDER BY phase, sort_order'
    );
    
    console.log('Tasks for Project 52:');
    tasks.forEach(t => {
      console.log(`  ID: ${t.id}, Phase: ${t.phase}, Status: ${t.status}, Title: ${t.title}`);
    });
    
    connection.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

findTask();
