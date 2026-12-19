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

async function verifyStatus() {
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
    
    // Get Phase 4 tasks
    const [tasks] = await connection.query(
      'SELECT id, title, status, phase FROM tasks WHERE project_id = 52 AND phase = 4 ORDER BY id'
    );
    
    console.log('Phase 4 Tasks Status:');
    console.log('='.repeat(80));
    tasks.forEach(t => {
      const status = t.status === 'Done' ? '✅' : '🟡';
      console.log(`${status} Task ${t.id}: ${t.title}`);
      console.log(`   Status: ${t.status}`);
    });
    
    // Get overall progress
    const [progress] = await connection.query(`
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) as completed_tasks
      FROM tasks
      WHERE project_id = 52
    `);

    console.log('\n' + '='.repeat(80));
    console.log(`Project 52 Overall Progress: ${progress[0].completed_tasks}/${progress[0].total_tasks} tasks complete (${Math.round((progress[0].completed_tasks / progress[0].total_tasks) * 100)}%)`);

    connection.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

verifyStatus();
