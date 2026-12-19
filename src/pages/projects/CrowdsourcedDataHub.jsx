/**
 * Crowdsourced Data Verification Hub Component
 * 
 * Allows community members to submit crime data and verifiers to review
 * and approve submissions with quality scoring and reputation tracking.
 */

import React, { useState, useEffect } from 'react';
import './CrowdsourcedDataHub.css';

const CrowdsourcedDataHub = () => {
  const [activeTab, setActiveTab] = useState('submit');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Submit form state
  const [formData, setFormData] = useState({
    crime_type: '',
    location: '',
    date: '',
    description: '',
    evidence_url: ''
  });

  // Data state
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [userStats, setUserStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [verificationStats, setVerificationStats] = useState(null);
  const [userSubmissions, setUserSubmissions] = useState([]);

  // Filter state
  const [selectedPeriod, setSelectedPeriod] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Get auth token
  const getAuthToken = () => {
    return localStorage.getItem('token') || '';
  };

  const getUserId = () => {
    return localStorage.getItem('userId') || 'user_default';
  };

  /**
   * Submit crowdsourced data
   */
  const handleSubmitData = async () => {
    if (!formData.crime_type || !formData.location || !formData.date) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch('http://localhost:3001/api/crowdsourced/submit', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setFormData({
          crime_type: '',
          location: '',
          date: '',
          description: '',
          evidence_url: ''
        });
        setError(null);
        alert('Data submitted successfully! Thank you for contributing.');
        loadUserSubmissions();
      } else {
        setError(result.error || 'Failed to submit data');
      }
    } catch (err) {
      setError(err.message || 'Error submitting data');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load pending submissions
   */
  const loadPendingSubmissions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('http://localhost:3001/api/crowdsourced/pending', {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setPendingSubmissions(result.data.submissions);
      } else {
        setError(result.error || 'Failed to load pending submissions');
      }
    } catch (err) {
      setError(err.message || 'Error loading pending submissions');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Verify submission
   */
  const handleVerifySubmission = async (submissionId, approved, qualityScore, notes) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`http://localhost:3001/api/crowdsourced/${submissionId}/verify`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          approved,
          quality_score: qualityScore,
          notes
        })
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        alert(`Submission ${approved ? 'approved' : 'rejected'} successfully!`);
        loadPendingSubmissions();
      } else {
        setError(result.error || 'Failed to verify submission');
      }
    } catch (err) {
      setError(err.message || 'Error verifying submission');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load user statistics
   */
  const loadUserStats = async () => {
    try {
      const userId = getUserId();
      const response = await fetch(`http://localhost:3001/api/crowdsourced/user-stats?user_id=${userId}`, {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setUserStats(result.data);
      }
    } catch (err) {
      console.error('Error loading user stats:', err);
    }
  };

  /**
   * Load leaderboard
   */
  const loadLeaderboard = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ period: selectedPeriod });
      const response = await fetch(`http://localhost:3001/api/crowdsourced/leaderboard?${params}`, {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setLeaderboard(result.data.leaderboard);
      } else {
        setError(result.error || 'Failed to load leaderboard');
      }
    } catch (err) {
      setError(err.message || 'Error loading leaderboard');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load verification statistics
   */
  const loadVerificationStats = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/crowdsourced/stats/verification', {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setVerificationStats(result.data.statistics);
      }
    } catch (err) {
      console.error('Error loading verification stats:', err);
    }
  };

  /**
   * Load user submissions
   */
  const loadUserSubmissions = async () => {
    try {
      const userId = getUserId();
      const params = new URLSearchParams();
      if (selectedStatus) params.append('status', selectedStatus);

      const response = await fetch(`http://localhost:3001/api/crowdsourced/user/${userId}?${params}`, {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setUserSubmissions(result.data.submissions);
      }
    } catch (err) {
      console.error('Error loading user submissions:', err);
    }
  };

  // Load initial data
  useEffect(() => {
    loadUserStats();
    loadVerificationStats();
    loadUserSubmissions();
  }, []);

  /**
   * Render submit tab
   */
  const renderSubmitTab = () => (
    <div className="tab-content">
      <div className="submit-section">
        <h3>Submit Crime Data</h3>
        <p className="subtitle">Help us verify and improve crime data by submitting information from your community.</p>

        <div className="form-group">
          <label>Crime Type *</label>
          <select
            value={formData.crime_type}
            onChange={(e) => setFormData({ ...formData, crime_type: e.target.value })}
          >
            <option value="">Select crime type</option>
            <option value="murder">Murder</option>
            <option value="robbery">Robbery</option>
            <option value="assault">Assault</option>
            <option value="burglary">Burglary</option>
            <option value="theft">Theft</option>
            <option value="fraud">Fraud</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="form-group">
          <label>Location *</label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="e.g., 123 Main St, Austin, TX"
          />
        </div>

        <div className="form-group">
          <label>Date *</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Provide details about the incident..."
            rows="4"
          />
        </div>

        <div className="form-group">
          <label>Evidence URL</label>
          <input
            type="url"
            value={formData.evidence_url}
            onChange={(e) => setFormData({ ...formData, evidence_url: e.target.value })}
            placeholder="https://example.com/evidence"
          />
        </div>

        <button onClick={handleSubmitData} className="btn-primary" disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Data'}
        </button>
      </div>
    </div>
  );

  /**
   * Render verify tab
   */
  const renderVerifyTab = () => (
    <div className="tab-content">
      <div className="verify-section">
        <h3>Verify Submissions</h3>
        <p className="subtitle">Review and verify community submissions to ensure data quality.</p>

        {pendingSubmissions.length > 0 ? (
          <div className="submissions-list">
            {pendingSubmissions.map((submission) => (
              <div key={submission.submission_id} className="submission-card">
                <div className="submission-header">
                  <h4>{submission.crime_type}</h4>
                  <span className="badge pending">Pending</span>
                </div>
                <p className="submission-location">📍 {submission.location}</p>
                <p className="submission-date">📅 {new Date(submission.date).toLocaleDateString()}</p>
                {submission.description && (
                  <p className="submission-description">{submission.description}</p>
                )}
                {submission.evidence_url && (
                  <a href={submission.evidence_url} target="_blank" rel="noopener noreferrer" className="evidence-link">
                    View Evidence →
                  </a>
                )}
                <div className="verification-controls">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    defaultValue="50"
                    className="quality-slider"
                    id={`quality-${submission.submission_id}`}
                  />
                  <div className="button-group">
                    <button
                      onClick={() => {
                        const quality = document.getElementById(`quality-${submission.submission_id}`).value;
                        handleVerifySubmission(submission.submission_id, true, quality, 'Approved');
                      }}
                      className="btn-approve"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleVerifySubmission(submission.submission_id, false, 0, 'Rejected')}
                      className="btn-reject"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No pending submissions to verify.</p>
          </div>
        )}

        <button onClick={loadPendingSubmissions} className="btn-secondary">
          Refresh Submissions
        </button>
      </div>
    </div>
  );

  /**
   * Render my submissions tab
   */
  const renderMySubmissionsTab = () => (
    <div className="tab-content">
      <div className="my-submissions-section">
        <h3>My Submissions</h3>

        <div className="filter-section">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
          <button onClick={loadUserSubmissions} className="btn-secondary">
            Filter
          </button>
        </div>

        {userSubmissions.length > 0 ? (
          <div className="submissions-list">
            {userSubmissions.map((submission) => (
              <div key={submission.submission_id} className="submission-card">
                <div className="submission-header">
                  <h4>{submission.crime_type}</h4>
                  <span className={`badge ${submission.status}`}>{submission.status}</span>
                </div>
                <p className="submission-location">📍 {submission.location}</p>
                <p className="submission-date">📅 {new Date(submission.date).toLocaleDateString()}</p>
                {submission.quality_score && (
                  <p className="quality-score">Quality Score: <strong>{submission.quality_score}/100</strong></p>
                )}
                {submission.verification_notes && (
                  <p className="verification-notes">Notes: {submission.verification_notes}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>You haven't submitted any data yet.</p>
          </div>
        )}
      </div>
    </div>
  );

  /**
   * Render leaderboard tab
   */
  const renderLeaderboardTab = () => (
    <div className="tab-content">
      <div className="leaderboard-section">
        <h3>Contributor Leaderboard</h3>

        <div className="filter-section">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="month">This Month</option>
            <option value="week">This Week</option>
          </select>
          <button onClick={loadLeaderboard} className="btn-secondary">
            Load Leaderboard
          </button>
        </div>

        {leaderboard.length > 0 ? (
          <div className="leaderboard-list">
            {leaderboard.map((entry, index) => (
              <div key={entry.user_id} className={`leaderboard-entry rank-${index + 1}`}>
                <div className="rank-badge">#{index + 1}</div>
                <div className="user-info">
                  <h4>{entry.username}</h4>
                  <p className="rank-title">{entry.rank}</p>
                </div>
                <div className="stats">
                  <div className="stat">
                    <span className="label">Submissions</span>
                    <span className="value">{entry.submissions}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Verified</span>
                    <span className="value">{entry.verified}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Quality</span>
                    <span className="value">{entry.avg_quality?.toFixed(1)}</span>
                  </div>
                  <div className="stat">
                    <span className="label">Reputation</span>
                    <span className="value">{entry.reputation_score}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No leaderboard data available.</p>
          </div>
        )}
      </div>
    </div>
  );

  /**
   * Render dashboard tab
   */
  const renderDashboardTab = () => (
    <div className="tab-content">
      <div className="dashboard-section">
        <h3>Dashboard</h3>

        {userStats && (
          <div className="stats-grid">
            <div className="stat-card">
              <h4>My Submissions</h4>
              <p className="stat-value">{userStats.submissions?.total_submissions || 0}</p>
              <p className="stat-label">Total</p>
            </div>
            <div className="stat-card">
              <h4>Verified</h4>
              <p className="stat-value">{userStats.submissions?.verified_count || 0}</p>
              <p className="stat-label">Approved</p>
            </div>
            <div className="stat-card">
              <h4>Quality Score</h4>
              <p className="stat-value">{userStats.submissions?.avg_quality_score?.toFixed(1) || 'N/A'}</p>
              <p className="stat-label">Average</p>
            </div>
            <div className="stat-card">
              <h4>Reputation</h4>
              <p className="stat-value">{userStats.reputation?.reputation_score || 0}</p>
              <p className="stat-label">{userStats.reputation?.rank || 'Novice'}</p>
            </div>
          </div>
        )}

        {verificationStats && (
          <div className="verification-stats">
            <h4>Overall Statistics</h4>
            <div className="stats-grid">
              <div className="stat-card">
                <h5>Total Submissions</h5>
                <p className="stat-value">{verificationStats.total_submissions || 0}</p>
              </div>
              <div className="stat-card">
                <h5>Pending</h5>
                <p className="stat-value">{verificationStats.pending_count || 0}</p>
              </div>
              <div className="stat-card">
                <h5>Verified</h5>
                <p className="stat-value">{verificationStats.verified_count || 0}</p>
              </div>
              <div className="stat-card">
                <h5>Contributors</h5>
                <p className="stat-value">{verificationStats.total_contributors || 0}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="crowdsourced-hub">
      <div className="header">
        <h1>Crowdsourced Data Verification Hub</h1>
        <p>Community-driven crime data verification and quality assurance</p>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab-button ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`tab-button ${activeTab === 'submit' ? 'active' : ''}`}
          onClick={() => setActiveTab('submit')}
        >
          Submit Data
        </button>
        <button
          className={`tab-button ${activeTab === 'verify' ? 'active' : ''}`}
          onClick={() => setActiveTab('verify')}
        >
          Verify Submissions
        </button>
        <button
          className={`tab-button ${activeTab === 'my-submissions' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-submissions')}
        >
          My Submissions
        </button>
        <button
          className={`tab-button ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          Leaderboard
        </button>
      </div>

      <div className="tab-container">
        {loading && activeTab !== 'dashboard' && <div className="loading">Loading...</div>}
        {activeTab === 'dashboard' && renderDashboardTab()}
        {activeTab === 'submit' && renderSubmitTab()}
        {activeTab === 'verify' && renderVerifyTab()}
        {activeTab === 'my-submissions' && renderMySubmissionsTab()}
        {activeTab === 'leaderboard' && renderLeaderboardTab()}
      </div>
    </div>
  );
};

export default CrowdsourcedDataHub;
