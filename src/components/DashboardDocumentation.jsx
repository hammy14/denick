import { useState } from 'react'

/**
 * Dashboard Documentation Component
 * Task 723: Add Dashboard Documentation
 * 
 * Features:
 * - View documentation
 * - Search documentation
 * - View code examples
 * - API reference
 */

export default function DashboardDocumentation({ onClose }) {
  const [selectedSection, setSelectedSection] = useState('overview')
  const [searchTerm, setSearchTerm] = useState('')

  const sections = {
    overview: {
      title: 'Dashboard Overview',
      content: `
The Project Tracker Dashboard provides a comprehensive view of all your projects and tasks.

Key Features:
• Real-time project status and metrics
• Task management with Kanban board
• Advanced filtering and search
• Analytics and insights
• Team collaboration tools
• Mobile support

Getting Started:
1. Navigate to the dashboard
2. View your active projects in the KPI cards
3. Use filters to find specific projects
4. Click on a project to view details
      `,
    },
    features: {
      title: 'Features Guide',
      content: `
Dashboard Features:

1. KPI Cards
   - Display key metrics at a glance
   - Show active projects, open tasks, and more
   - Click to drill down into details

2. Project Filters
   - Filter by status (Active, On Hold, Completed, Cancelled)
   - Search by project name or ID
   - View completion percentage

3. Analytics
   - Health scores for each project
   - Velocity trends over time
   - Task distribution by status, priority, type, size
   - Burndown charts

4. Task Management
   - Quick task creation with ⌘K
   - Kanban board for visual task management
   - Task assignment and tracking
   - Overdue and at-risk alerts

5. Advanced Features
   - Automation rules
   - Task scheduling and deadlines
   - Recurring tasks
   - Notifications and reminders
      `,
    },
    api: {
      title: 'API Reference',
      content: `
Dashboard API Endpoints:

GET /api/pt/projects
  Returns list of all projects
  Response: { id, name, status, task_count, done_count, ... }

GET /api/pt/tasks
  Returns list of all tasks
  Response: { id, title, status, priority, ... }

GET /api/pt/analysis
  Returns analytics data
  Response: { health_scores, velocity, distribution, ... }

POST /api/pt/tasks
  Create a new task
  Body: { title, description, project_id, ... }

PATCH /api/pt/tasks/:id
  Update a task
  Body: { status, priority, assignee, ... }

DELETE /api/pt/tasks/:id
  Delete a task
      `,
    },
    examples: {
      title: 'Code Examples',
      content: `
Example 1: Creating a Task
\`\`\`javascript
const response = await fetch('/api/pt/tasks', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'New Task',
    description: 'Task description',
    project_id: 37,
    priority: 'High'
  })
})
const task = await response.json()
\`\`\`

Example 2: Filtering Projects
\`\`\`javascript
const projects = await fetch('/api/pt/projects')
  .then(r => r.json())
  .then(data => data.filter(p => p.status === 'Active'))
\`\`\`

Example 3: Getting Analytics
\`\`\`javascript
const analytics = await fetch('/api/pt/analysis')
  .then(r => r.json())
console.log(analytics.health_scores)
console.log(analytics.velocity)
\`\`\`
      `,
    },
    troubleshooting: {
      title: 'Troubleshooting',
      content: `
Common Issues and Solutions:

Issue: Dashboard not loading
Solution: 
  1. Check internet connection
  2. Clear browser cache
  3. Refresh the page
  4. Check browser console for errors

Issue: Filters not working
Solution:
  1. Ensure filters are properly selected
  2. Check that data exists for selected filters
  3. Try resetting filters
  4. Refresh the page

Issue: Tasks not appearing
Solution:
  1. Check project status
  2. Verify task status filters
  3. Check search term
  4. Ensure tasks are assigned to current project

Issue: Mobile view not responsive
Solution:
  1. Check device orientation
  2. Clear browser cache
  3. Update browser
  4. Try different browser

Issue: Notifications not working
Solution:
  1. Check notification preferences
  2. Ensure notifications are enabled
  3. Check browser notification settings
  4. Verify email settings
      `,
    },
  }

  const filteredSections = Object.entries(sections).filter(([key, section]) =>
    section.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    section.content.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    }}>
      <div style={{
        background: 'white',
        borderRadius: 8,
        padding: '2rem',
        maxWidth: '1000px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>📚 Dashboard Documentation</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        {/* Search */}
        <div style={{ marginBottom: '1.5rem' }}>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search documentation..."
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid var(--border)',
              borderRadius: 4,
              fontSize: '0.85rem',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '2rem' }}>
          {/* Navigation */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {filteredSections.map(([key, section]) => (
              <button
                key={key}
                onClick={() => setSelectedSection(key)}
                style={{
                  textAlign: 'left',
                  padding: '0.75rem',
                  background: selectedSection === key ? 'var(--blue)' : 'transparent',
                  color: selectedSection === key ? 'white' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {section.title}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{
            padding: '1rem',
            background: 'var(--gray-50)',
            borderRadius: 6,
            fontSize: '0.85rem',
            lineHeight: '1.6',
            whiteSpace: 'pre-wrap',
            fontFamily: 'monospace',
            maxHeight: '500px',
            overflowY: 'auto',
          }}>
            {sections[selectedSection]?.content}
          </div>
        </div>
      </div>
    </div>
  )
}
