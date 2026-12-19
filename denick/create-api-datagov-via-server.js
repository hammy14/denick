import mysql from 'mysql2/promise'

// Use the same connection that the server uses
const pool = await mysql.createPool({
  host: '132.148.76.22',
  user: 'TexSparky',
  password: 'Sparky#2020',
  database: 'tex7275_ProjectTracker',
  waitForConnections: true,
  connectionLimit: 1,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelayMs: 0
})

const project = {
  name: 'CaseCipher - api.data.gov Integration',
  description: 'Integrate federal crime statistics and data from api.data.gov into CaseCipher platform',
  status: 'Active',
  site_id: 2
}

const tasks = [
  { title: 'Crime Statistics Dashboard - BJS Integration', description: 'Create a comprehensive crime statistics dashboard', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 40, actual_hours: 15, phase: 1 },
  { title: 'Geographic Crime Heatmap - Real-time Data Overlay', description: 'Enhance existing Leaflet map with real-time crime statistics', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'L', assignee: 'Eric', est_hours: 35, actual_hours: 12, phase: 1 },
  { title: 'Victim Demographics Analysis Tool', description: 'Integrate FBI crime data to analyze victim demographics', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 30, actual_hours: 10, phase: 1 },
  { title: 'Cold Cases Integration - LEARCAT API', description: 'Connect to federal cold case databases', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 45, actual_hours: 18, phase: 2 },
  { title: 'Arrest & Sentencing Data - BJS Integration', description: 'Add federal arrest and sentencing statistics', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 28, actual_hours: 10, phase: 2 },
  { title: 'Jurisdiction & Legal Information Database', description: 'Integrate federal justice statistics', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'M', assignee: 'Eric', est_hours: 25, actual_hours: 9, phase: 2 },
  { title: 'Predictive Analytics Dashboard', description: 'Create analytics dashboard using historical data', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 50, actual_hours: 20, phase: 3 },
  { title: 'Comparative Crime Analysis Tool', description: 'Build tool to compare serial killer crime patterns', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 40, actual_hours: 15, phase: 3 },
  { title: 'Law Enforcement Resource Hub', description: 'Create dedicated section for law enforcement professionals', type: 'Enhancement', status: 'Backlog', priority: 'Medium', shirt_size: 'L', assignee: 'Eric', est_hours: 45, actual_hours: 18, phase: 3 },
  { title: 'Crowdsourced Data Verification System', description: 'Allow community to verify and contribute data', type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'L', assignee: 'Eric', est_hours: 40, actual_hours: 15, phase: 4 },
  { title: 'Research Paper Integration & Publication', description: 'Connect to academic databases', type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'L', assignee: 'Eric', est_hours: 45, actual_hours: 18, phase: 4 },
  { title: 'Educational Curriculum & Learning Modules', description: 'Develop educational modules for criminology students', type: 'Enhancement', status: 'Backlog', priority: 'Low', shirt_size: 'L', assignee: 'Eric', est_hours: 50, actual_hours: 20, phase: 4 },
  { title: 'API Integration Architecture & Setup', description: 'Set up API integration layer with rate limiting', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'L', assignee: 'Eric', est_hours: 35, actual_hours: 12, phase: 1 },
  { title: 'Database Schema & Caching Infrastructure', description: 'Create database schema for caching federal API data', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'M', assignee: 'Eric', est_hours: 30, actual_hours: 10, phase: 1 },
  { title: 'Security & API Key Management', description: 'Implement secure API key storage and encryption', type: 'Enhancement', status: 'Backlog', priority: 'Critical', shirt_size: 'M', assignee: 'Eric', est_hours: 25, actual_hours: 8, phase: 1 },
  { title: 'Testing & Quality Assurance Framework', description: 'Set up comprehensive testing framework', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 28, actual_hours: 10, phase: 1 },
  { title: 'Monitoring, Logging & Analytics Setup', description: 'Implement comprehensive monitoring and logging', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 30, actual_hours: 11, phase: 1 },
  { title: 'Documentation & Deployment Guide', description: 'Create comprehensive documentation', type: 'Enhancement', status: 'Backlog', priority: 'High', shirt_size: 'M', assignee: 'Eric', est_hours: 20, actual_hours: 7, phase: 1 }
]

async function createProject() {
  try {
    console.log('🚀 Creating CaseCipher - api.data.gov Integration Project\n')
    
    const [projectResult] = await pool.query(
      'INSERT INTO projects (name, description, status, site_id) VALUES (?, ?, ?, ?)',
      [project.name, project.description, project.status, project.site_id]
    )
    const projectId = projectResult.insertId
    console.log(`✅ Project created with ID: ${projectId}\n`)

    let taskCount = 0
    for (const task of tasks) {
      await pool.query(
        'INSERT INTO tasks (project_id, title, description, type, status, priority, shirt_size, assignee, est_hours, actual_hours, phase) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [projectId, task.title, task.description, task.type, task.status, task.priority, task.shirt_size, task.assignee, task.est_hours, task.actual_hours, task.phase]
      )
      taskCount++
      console.log(`   ✓ Task ${taskCount}: ${task.title}`)
    }

    console.log(`\n✅ Project successfully created with ${taskCount} tasks!`)
    process.exit(0)
  } catch (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

createProject()
