/**
 * Mark Task 1169 as Done in the database
 */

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

async function markTaskDone() {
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

    // Mark task 1169 as Done
    const query = `
      UPDATE tasks 
      SET status = 'Done', updated_at = NOW()
      WHERE id = 1169
    `;

    const result = await connection.query(query);
    console.log('✅ Task 1169 marked as Done');
    console.log(`Rows affected: ${result[0].affectedRows}`);

    // Get updated task info
    const [tasks] = await connection.query(
      'SELECT id, title, status FROM tasks WHERE id = 1169'
    );
    if (tasks.length > 0) {
      console.log('Updated task:', tasks[0]);
    }

    // Get project progress
    const [progress] = await connection.query(`
      SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) as completed_tasks
      FROM tasks
      WHERE project_id = 52
    `);

    console.log(`\nProject 52 Progress: ${progress[0].completed_tasks}/${progress[0].total_tasks} tasks complete (${Math.round((progress[0].completed_tasks / progress[0].total_tasks) * 100)}%)`);

    connection.release();
    await pool.end();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

markTaskDone();
