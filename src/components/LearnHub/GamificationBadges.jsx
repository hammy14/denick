/**
 * Gamification Badges Component
 * Task 1623: Integrate Gamification with Learn Hub
 * Displays badges, achievements, and progress tracking
 */

import React, { useState, useEffect } from 'react';
import './GamificationBadges.css';

const GamificationBadges = ({ userId, onBadgeEarned }) => {
  const [badges, setBadges] = useState([]);
  const [userBadges, setUserBadges] = useState([]);
  const [points, setPoints] = useState(0);
  const [level, setLevel] = useState(1);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('badges');

  // Badge definitions
  const badgeDefinitions = {
    'first-lesson': {
      id: 'first-lesson',
      name: 'First Steps',
      description: 'Complete your first lesson',
      icon: '🎓',
      points: 10,
      rarity: 'common'
    },
    'course-master': {
      id: 'course-master',
      name: 'Course Master',
      description: 'Complete an entire course',
      icon: '🏆',
      points: 100,
      rarity: 'rare'
    },
    'knowledge-seeker': {
      id: 'knowledge-seeker',
      name: 'Knowledge Seeker',
      description: 'Complete 10 lessons',
      icon: '📚',
      points: 50,
      rarity: 'uncommon'
    },
    'perfect-score': {
      id: 'perfect-score',
      name: 'Perfect Score',
      description: 'Score 100% on a knowledge check',
      icon: '⭐',
      points: 75,
      rarity: 'rare'
    },
    'streak-master': {
      id: 'streak-master',
      name: 'Streak Master',
      description: 'Maintain a 7-day learning streak',
      icon: '🔥',
      points: 150,
      rarity: 'epic'
    },
    'community-helper': {
      id: 'community-helper',
      name: 'Community Helper',
      description: 'Help 5 other learners',
      icon: '🤝',
      points: 60,
      rarity: 'uncommon'
    },
    'speed-learner': {
      id: 'speed-learner',
      name: 'Speed Learner',
      description: 'Complete a course in record time',
      icon: '⚡',
      points: 80,
      rarity: 'rare'
    },
    'legendary': {
      id: 'legendary',
      name: 'Legendary Learner',
      description: 'Earn 10 badges',
      icon: '👑',
      points: 500,
      rarity: 'legendary'
    }
  };

  // Fetch user badges
  const fetchUserBadges = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/gamification/badges?userId=${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch badges');
      const data = await response.json();
      setUserBadges(data.data.badges || []);
      setPoints(data.data.points || 0);
      setLevel(data.data.level || 1);
      setAchievements(data.data.achievements || []);
    } catch (err) {
      console.error('Error fetching badges:', err);
    } finally {
      setLoading(false);
    }
  };

  // Award badge
  const awardBadge = async (badgeId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/gamification/award-badge', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ badgeId, userId })
      });

      if (!response.ok) throw new Error('Failed to award badge');
      const data = await response.json();
      
      // Update state
      setUserBadges(prev => [...prev, data.data.badge]);
      setPoints(prev => prev + (badgeDefinitions[badgeId]?.points || 0));

      if (onBadgeEarned) {
        onBadgeEarned(badgeId, badgeDefinitions[badgeId]);
      }

      return true;
    } catch (err) {
      console.error('Error awarding badge:', err);
      return false;
    }
  };

  // Calculate level from points
  const calculateLevel = (totalPoints) => {
    return Math.floor(totalPoints / 500) + 1;
  };

  // Get progress to next level
  const getProgressToNextLevel = () => {
    const currentLevelPoints = (level - 1) * 500;
    const nextLevelPoints = level * 500;
    const progressInLevel = points - currentLevelPoints;
    const pointsNeeded = nextLevelPoints - currentLevelPoints;
    return Math.round((progressInLevel / pointsNeeded) * 100);
  };

  // Get earned badges
  const earnedBadgeIds = userBadges.map(b => b.badge_id);
  const unlockedBadges = Object.values(badgeDefinitions).filter(b => 
    earnedBadgeIds.includes(b.id)
  );
  const lockedBadges = Object.values(badgeDefinitions).filter(b => 
    !earnedBadgeIds.includes(b.id)
  );

  useEffect(() => {
    if (userId) {
      fetchUserBadges();
    }
  }, [userId]);

  return (
    <div className="gamification-container">
      {/* Header with Points and Level */}
      <div className="gamification-header">
        <div className="level-display">
          <div className="level-badge">
            <span className="level-number">{level}</span>
          </div>
          <div className="level-info">
            <h3>Level {level}</h3>
            <p className="level-title">
              {level <= 2 ? 'Novice' : level <= 5 ? 'Intermediate' : level <= 10 ? 'Advanced' : 'Master'}
            </p>
          </div>
        </div>

        <div className="points-display">
          <div className="points-value">{points}</div>
          <div className="points-label">Total Points</div>
        </div>

        <div className="progress-to-next">
          <div className="progress-label">Progress to Level {level + 1}</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${getProgressToNextLevel()}%` }}></div>
          </div>
          <div className="progress-text">{getProgressToNextLevel()}%</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="gamification-tabs">
        <button
          className={`tab-button ${activeTab === 'badges' ? 'active' : ''}`}
          onClick={() => setActiveTab('badges')}
        >
          Badges ({unlockedBadges.length}/{Object.keys(badgeDefinitions).length})
        </button>
        <button
          className={`tab-button ${activeTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setActiveTab('achievements')}
        >
          Achievements ({achievements.length})
        </button>
        <button
          className={`tab-button ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          Leaderboard
        </button>
      </div>

      {/* Badges Tab */}
      {activeTab === 'badges' && (
        <div className="tab-content">
          {/* Unlocked Badges */}
          {unlockedBadges.length > 0 && (
            <div className="badges-section">
              <h3 className="section-title">🏆 Unlocked Badges</h3>
              <div className="badges-grid">
                {unlockedBadges.map(badge => (
                  <div key={badge.id} className="badge-card unlocked">
                    <div className="badge-icon">{badge.icon}</div>
                    <h4>{badge.name}</h4>
                    <p className="badge-description">{badge.description}</p>
                    <div className="badge-meta">
                      <span className="badge-points">+{badge.points} pts</span>
                      <span className={`badge-rarity ${badge.rarity}`}>
                        {badge.rarity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Locked Badges */}
          {lockedBadges.length > 0 && (
            <div className="badges-section">
              <h3 className="section-title">🔒 Locked Badges</h3>
              <div className="badges-grid">
                {lockedBadges.map(badge => (
                  <div key={badge.id} className="badge-card locked">
                    <div className="badge-icon locked-icon">🔒</div>
                    <h4>{badge.name}</h4>
                    <p className="badge-description">{badge.description}</p>
                    <div className="badge-meta">
                      <span className="badge-points">+{badge.points} pts</span>
                      <span className={`badge-rarity ${badge.rarity}`}>
                        {badge.rarity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {Object.keys(badgeDefinitions).length === 0 && (
            <div className="empty-state">
              <p>No badges available yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Achievements Tab */}
      {activeTab === 'achievements' && (
        <div className="tab-content">
          <div className="achievements-list">
            {achievements.length > 0 ? (
              achievements.map((achievement, idx) => (
                <div key={idx} className="achievement-item">
                  <div className="achievement-icon">⭐</div>
                  <div className="achievement-info">
                    <h4>{achievement.title}</h4>
                    <p>{achievement.description}</p>
                    <span className="achievement-date">
                      {new Date(achievement.unlockedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="achievement-points">+{achievement.points}</div>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <p>No achievements unlocked yet. Keep learning!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <div className="tab-content">
          <div className="leaderboard">
            <div className="leaderboard-header">
              <span className="rank">Rank</span>
              <span className="name">User</span>
              <span className="level">Level</span>
              <span className="points">Points</span>
            </div>
            <div className="leaderboard-list">
              {[
                { rank: 1, name: 'Alex Chen', level: 15, points: 7500 },
                { rank: 2, name: 'Jordan Smith', level: 12, points: 6200 },
                { rank: 3, name: 'Casey Johnson', level: 11, points: 5800 },
                { rank: 4, name: 'You', level, points, isUser: true },
                { rank: 5, name: 'Morgan Lee', level: 8, points: 4100 }
              ].map((entry, idx) => (
                <div 
                  key={idx} 
                  className={`leaderboard-entry ${entry.isUser ? 'current-user' : ''}`}
                >
                  <span className="rank">
                    {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
                  </span>
                  <span className="name">{entry.name}</span>
                  <span className="level">Lvl {entry.level}</span>
                  <span className="points">{entry.points.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GamificationBadges;
