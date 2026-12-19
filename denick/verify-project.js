import mysql from 'mysql2/promise'

const pool = await mysql.createPool({
  host: '132.148.76.22',
  user: 'TexSparky',
  password: 'Sparky#2020',
  database: 'tex7275_ProjectTracker',
  waitForConnections: true,
  connectionLimit: 1
})

try {
  const [projects] = await pool.query('SELECT * FROM projects WHERE name LIKE "%api.data.gov%"')
  console.log('Projects:', projects)
  
  const [tasks] = await pool.query('SELECT COUNT(*) as count FROM tasks WHERE project_id = 52')
  console.log('Tasks:', tasks)
  
  process.exit(0)
} catch (error) {
  console.error('Error:', error.message)
  process.exit(1)
} finally {
  await pool.end()
}
