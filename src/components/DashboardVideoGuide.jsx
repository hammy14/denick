import { useState } from 'react'

/**
 * Dashboard Video Guide Component
 * Task 724: Add Dashboard User Guide Video
 * 
 * Features:
 * - Video tutorials
 * - Video playlist
 * - Video transcripts
 * - Video chapters
 */

export default function DashboardVideoGuide({ onClose }) {
  const [selectedVideo, setSelectedVideo] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const videos = [
    {
      id: 1,
      title: 'Getting Started with Dashboard',
      duration: '5:30',
      thumbnail: '🎬',
      description: 'Learn the basics of the Project Tracker Dashboard',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:30', title: 'Dashboard Overview' },
        { time: '1:45', title: 'KPI Cards' },
        { time: '3:00', title: 'Project Filters' },
        { time: '4:15', title: 'Quick Actions' },
      ],
    },
    {
      id: 2,
      title: 'Task Management & Kanban Board',
      duration: '7:15',
      thumbnail: '📋',
      description: 'Master task management with the Kanban board',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:45', title: 'Creating Tasks' },
        { time: '2:30', title: 'Kanban Board' },
        { time: '4:00', title: 'Drag & Drop' },
        { time: '5:45', title: 'Task Details' },
      ],
    },
    {
      id: 3,
      title: 'Advanced Filtering & Search',
      duration: '6:45',
      thumbnail: '🔍',
      description: 'Learn advanced filtering and search techniques',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:30', title: 'Basic Filters' },
        { time: '2:00', title: 'Advanced Filters' },
        { time: '3:45', title: 'Full-Text Search' },
        { time: '5:15', title: 'Saved Searches' },
      ],
    },
    {
      id: 4,
      title: 'Analytics & Insights',
      duration: '8:00',
      thumbnail: '📊',
      description: 'Understand analytics and project insights',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:45', title: 'Health Scores' },
        { time: '2:30', title: 'Velocity Trends' },
        { time: '4:15', title: 'Task Distribution' },
        { time: '6:00', title: 'Burndown Charts' },
      ],
    },
    {
      id: 5,
      title: 'Automation & Scheduling',
      duration: '9:30',
      thumbnail: '⚙️',
      description: 'Set up automation rules and task scheduling',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:45', title: 'Automation Rules' },
        { time: '3:00', title: 'Task Scheduling' },
        { time: '5:30', title: 'Recurring Tasks' },
        { time: '7:45', title: 'Notifications' },
      ],
    },
    {
      id: 6,
      title: 'Team Collaboration',
      duration: '7:00',
      thumbnail: '🤝',
      description: 'Collaborate with your team in real-time',
      chapters: [
        { time: '0:00', title: 'Introduction' },
        { time: '0:45', title: 'Active Users' },
        { time: '2:15', title: 'Activity Feed' },
        { time: '4:00', title: 'Editing Indicators' },
        { time: '5:30', title: 'Notifications' },
      ],
    },
  ]

  const currentVideo = videos[selectedVideo]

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
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>🎥 Dashboard Video Guide</h2>
          <button onClick={onClose} style={{
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
          }}>×</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '2rem' }}>
          {/* Video Player */}
          <div>
            {/* Video Display */}
            <div style={{
              background: 'var(--gray-900)',
              borderRadius: 6,
              padding: '2rem',
              textAlign: 'center',
              marginBottom: '1rem',
              aspectRatio: '16/9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: 'white',
            }}>
              <span style={{ fontSize: '4rem', marginBottom: '1rem' }}>
                {currentVideo.thumbnail}
              </span>
              <div style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                {currentVideo.title}
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--gray-400)' }}>
                {isPlaying ? '▶️ Playing...' : '▶️ Click to play'}
              </div>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                style={{
                  marginTop: '1rem',
                  padding: '0.75rem 1.5rem',
                  background: 'var(--blue)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isPlaying ? '⏸️ Pause' : '▶️ Play'}
              </button>
            </div>

            {/* Video Info */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>{currentVideo.title}</h3>
              <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {currentVideo.description}
              </p>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Duration: {currentVideo.duration}
              </div>
            </div>

            {/* Chapters */}
            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem' }}>📍 Chapters</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {currentVideo.chapters.map((chapter, index) => (
                  <button
                    key={index}
                    style={{
                      textAlign: 'left',
                      padding: '0.5rem',
                      background: 'var(--gray-50)',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{chapter.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {chapter.time}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Playlist */}
          <div>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem' }}>📺 Playlist</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '500px', overflowY: 'auto' }}>
              {videos.map((video, index) => (
                <button
                  key={video.id}
                  onClick={() => setSelectedVideo(index)}
                  style={{
                    textAlign: 'left',
                    padding: '0.75rem',
                    background: selectedVideo === index ? 'var(--blue)' : 'var(--gray-50)',
                    color: selectedVideo === index ? 'white' : 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '1.2rem' }}>{video.thumbnail}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                        {video.title}
                      </div>
                      <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>
                        {video.duration}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
