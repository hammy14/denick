/**
 * Educational Hub Component
 * Displays courses, modules, progress tracking, and certificates
 */

import React, { useState, useEffect } from 'react';
import './EducationalHub.css';

const EducationalHub = () => {
  const [activeTab, setActiveTab] = useState('courses');
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [userCourses, setUserCourses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [stats, setStats] = useState(null);
  const [paths, setPaths] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    level: 'all',
    category: ''
  });
  const [pagination, setPagination] = useState({
    limit: 50,
    offset: 0,
    total: 0
  });

  // Fetch courses
  const fetchCourses = async (newFilters = filters) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      let url = '/api/education/courses?';
      url += `limit=${pagination.limit}&offset=${pagination.offset}`;
      url += `&level=${newFilters.level}`;
      if (newFilters.category) url += `&category=${encodeURIComponent(newFilters.category)}`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch courses');
      const data = await response.json();
      setCourses(data.data.courses);
      setPagination(prev => ({
        ...prev,
        total: data.data.count
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Get course details
  const handleSelectCourse = async (courseId) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/education/courses/${courseId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch course');
      const data = await response.json();
      setSelectedCourse(data.data);
      setActiveTab('details');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Enroll in course
  const handleEnroll = async (courseId) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/enroll', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ courseId })
      });

      if (!response.ok) throw new Error('Failed to enroll');
      alert('Successfully enrolled in course!');
      fetchUserCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user courses
  const fetchUserCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/user/courses', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch user courses');
      const data = await response.json();
      setUserCourses(data.data.courses);
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch certificates
  const fetchCertificates = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/user/certificates', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch certificates');
      const data = await response.json();
      setCertificates(data.data.certificates);
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch milestones
  const fetchMilestones = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/user/milestones', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch milestones');
      const data = await response.json();
      setMilestones(data.data.milestones);
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch learning paths
  const fetchPaths = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/education/paths', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch paths');
      const data = await response.json();
      setPaths(data.data.paths);
    } catch (err) {
      setError(err.message);
    }
  };

  // Initial load
  useEffect(() => {
    fetchCourses();
    fetchUserCourses();
    fetchCertificates();
    fetchMilestones();
    fetchStats();
    fetchPaths();
  }, []);

  return (
    <div className="educational-hub">
      <div className="hub-header">
        <h1>Educational Hub</h1>
        <p>Learn crime data analysis and law enforcement training</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="hub-tabs">
        <button
          className={`tab-button ${activeTab === 'courses' ? 'active' : ''}`}
          onClick={() => setActiveTab('courses')}
        >
          Course Catalog
        </button>
        <button
          className={`tab-button ${activeTab === 'my-courses' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-courses')}
        >
          My Courses ({userCourses.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
          disabled={!selectedCourse}
        >
          Course Details
        </button>
        <button
          className={`tab-button ${activeTab === 'certificates' ? 'active' : ''}`}
          onClick={() => setActiveTab('certificates')}
        >
          Certificates ({certificates.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'paths' ? 'active' : ''}`}
          onClick={() => setActiveTab('paths')}
        >
          Learning Paths
        </button>
        <button
          className={`tab-button ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          Statistics
        </button>
      </div>

      {/* Course Catalog Tab */}
      {activeTab === 'courses' && (
        <div className="tab-content">
          <div className="filters">
            <select
              value={filters.level}
              onChange={(e) => {
                const newFilters = { ...filters, level: e.target.value };
                setFilters(newFilters);
                fetchCourses(newFilters);
              }}
              className="filter-select"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <input
              type="text"
              placeholder="Filter by category..."
              value={filters.category}
              onChange={(e) => {
                const newFilters = { ...filters, category: e.target.value };
                setFilters(newFilters);
                fetchCourses(newFilters);
              }}
              className="filter-input"
            />
          </div>

          {loading && <div className="loading">Loading courses...</div>}

          <div className="courses-grid">
            {courses.map(course => (
              <div key={course.course_id} className="course-card">
                <div className="course-header">
                  <h3>{course.title}</h3>
                  <span className="level-badge">{course.level}</span>
                </div>
                <p className="course-description">{course.description}</p>
                <div className="course-meta">
                  <span className="duration">{course.duration_hours}h</span>
                  <span className="rating">⭐ {course.rating || 'N/A'}</span>
                </div>
                <div className="course-actions">
                  <button
                    onClick={() => handleSelectCourse(course.course_id)}
                    className="view-button"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleEnroll(course.course_id)}
                    className="enroll-button"
                  >
                    Enroll
                  </button>
                </div>
              </div>
            ))}
          </div>

          {courses.length === 0 && !loading && (
            <div className="no-results">No courses found.</div>
          )}

          <div className="pagination">
            <button
              onClick={() => {
                setPagination(prev => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }));
                fetchCourses();
              }}
              disabled={pagination.offset === 0}
            >
              Previous
            </button>
            <span>
              Showing {pagination.offset + 1}-{Math.min(pagination.offset + pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <button
              onClick={() => {
                setPagination(prev => ({ ...prev, offset: prev.offset + prev.limit }));
                fetchCourses();
              }}
              disabled={pagination.offset + pagination.limit >= pagination.total}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* My Courses Tab */}
      {activeTab === 'my-courses' && (
        <div className="tab-content">
          <div className="my-courses-list">
            {userCourses.map(course => (
              <div key={course.enrollment_id} className="my-course-item">
                <div className="course-info">
                  <h3>{course.title}</h3>
                  <p>{course.description}</p>
                  <div className="course-meta">
                    <span className="level">{course.level}</span>
                    <span className="duration">{course.duration_hours}h</span>
                    <span className="status">{course.status}</span>
                  </div>
                </div>
                <div className="progress-section">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${course.progress}%` }}></div>
                  </div>
                  <span className="progress-text">{course.progress}% Complete</span>
                </div>
                <button
                  onClick={() => handleSelectCourse(course.course_id)}
                  className="continue-button"
                >
                  Continue Learning
                </button>
              </div>
            ))}
          </div>

          {userCourses.length === 0 && (
            <div className="no-results">You haven't enrolled in any courses yet.</div>
          )}
        </div>
      )}

      {/* Course Details Tab */}
      {activeTab === 'details' && selectedCourse && (
        <div className="tab-content">
          <div className="course-details">
            <h2>{selectedCourse.title}</h2>
            <p className="course-description">{selectedCourse.description}</p>
            
            <div className="course-info-grid">
              <div className="info-item">
                <strong>Level:</strong> {selectedCourse.level}
              </div>
              <div className="info-item">
                <strong>Duration:</strong> {selectedCourse.duration_hours} hours
              </div>
              <div className="info-item">
                <strong>Rating:</strong> ⭐ {selectedCourse.rating || 'N/A'}
              </div>
              <div className="info-item">
                <strong>Instructor:</strong> {selectedCourse.instructor || 'N/A'}
              </div>
            </div>

            {selectedCourse.modules && selectedCourse.modules.length > 0 && (
              <div className="modules-section">
                <h3>Course Modules</h3>
                <div className="modules-list">
                  {selectedCourse.modules.map((module, idx) => (
                    <div key={module.module_id} className="module-item">
                      <div className="module-number">{idx + 1}</div>
                      <div className="module-info">
                        <h4>{module.title}</h4>
                        <p>{module.description}</p>
                        <span className="duration">{module.duration_minutes} min</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button onClick={() => handleEnroll(selectedCourse.course_id)} className="enroll-button">
              Enroll in This Course
            </button>
          </div>
        </div>
      )}

      {/* Certificates Tab */}
      {activeTab === 'certificates' && (
        <div className="tab-content">
          <div className="certificates-list">
            {certificates.map(cert => (
              <div key={cert.certificate_id} className="certificate-item">
                <div className="certificate-icon">🏆</div>
                <div className="certificate-info">
                  <h3>{cert.title}</h3>
                  <p>Level: {cert.level}</p>
                  <p>Issued: {new Date(cert.issued_at).toLocaleDateString()}</p>
                </div>
                <button className="download-button">Download</button>
              </div>
            ))}
          </div>

          {certificates.length === 0 && (
            <div className="no-results">You haven't earned any certificates yet.</div>
          )}
        </div>
      )}

      {/* Learning Paths Tab */}
      {activeTab === 'paths' && (
        <div className="tab-content">
          <div className="paths-grid">
            {paths.map(path => (
              <div key={path.path_id} className="path-card">
                <h3>{path.title}</h3>
                <p>{path.description}</p>
                <div className="path-meta">
                  <span className="level">{path.level}</span>
                  <span className="duration">{path.duration_hours}h</span>
                </div>
                <div className="path-courses">
                  <h4>Courses in this path:</h4>
                  <ul>
                    {path.courses.map(course => (
                      <li key={course.course_id}>{course.title}</li>
                    ))}
                  </ul>
                </div>
                <button className="start-button">Start Path</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistics Tab */}
      {activeTab === 'stats' && stats && (
        <div className="tab-content">
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Courses</h3>
              <p className="stat-value">{stats.total_courses}</p>
            </div>
            <div className="stat-card">
              <h3>Total Enrollments</h3>
              <p className="stat-value">{stats.total_enrollments}</p>
            </div>
            <div className="stat-card">
              <h3>Completion Rate</h3>
              <p className="stat-value">{stats.completion_rate}%</p>
            </div>
            <div className="stat-card">
              <h3>Certificates Issued</h3>
              <p className="stat-value">{stats.total_certificates}</p>
            </div>
            <div className="stat-card">
              <h3>Avg Rating</h3>
              <p className="stat-value">⭐ {stats.avg_rating.toFixed(1)}</p>
            </div>
          </div>

          <div className="stats-section">
            <h3>Courses by Level</h3>
            <div className="level-stats">
              {Object.entries(stats.by_level || {}).map(([level, count]) => (
                <div key={level} className="level-item">
                  <span className="level-name">{level}</span>
                  <div className="bar" style={{ width: `${(count / Math.max(...Object.values(stats.by_level || {}))) * 100}%` }}></div>
                  <span className="count">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationalHub;
