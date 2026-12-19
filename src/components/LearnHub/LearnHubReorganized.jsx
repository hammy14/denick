/**
 * Reorganized Learn Hub Component
 * Tasks 1617-1624: Complete Learn Hub reorganization
 * Combines Learn Hub, Collecting 101, Conditions, and Imperfections
 * Includes knowledge checks, gamification, and enhanced UX
 */

import React, { useState, useEffect } from 'react';
import KnowledgeCheck from './KnowledgeCheck';
import GamificationBadges from './GamificationBadges';
import './LearnHubReorganized.css';

const LearnHubReorganized = () => {
  const [activeCategory, setActiveCategory] = useState('fundamentals');
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [userProgress, setUserProgress] = useState({});
  const [loading, setLoading] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Reorganized tab structure (Task 1621)
  const categories = {
    fundamentals: {
      name: 'Fundamentals',
      icon: '📚',
      description: 'Core concepts and basics',
      tabs: [
        {
          id: 'collecting-101',
          name: 'Collecting 101',
          description: 'Introduction to card collecting',
          lessons: [
            {
              id: 'intro-collecting',
              title: 'Introduction to Card Collecting',
              description: 'Learn the basics of card collecting',
              duration: '15 min',
              difficulty: 'beginner',
              content: 'Card collecting is a rewarding hobby...',
              knowledgeCheck: {
                id: 'kc-intro',
                title: 'Collecting 101 Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is the primary goal of card collecting?',
                    options: ['To make money', 'To build a personal collection', 'To trade with others', 'All of the above'],
                    correctAnswer: 'All of the above',
                    hint: 'Consider all possible motivations for collectors'
                  },
                  {
                    id: 'q2',
                    question: 'Which factor most affects card value?',
                    options: ['Age', 'Condition', 'Rarity', 'All of the above'],
                    correctAnswer: 'All of the above',
                    hint: 'Think about what makes cards valuable'
                  }
                ]
              }
            },
            {
              id: 'types-cards',
              title: 'Types of Cards',
              description: 'Explore different card types and categories',
              duration: '20 min',
              difficulty: 'beginner',
              content: 'There are many types of collectible cards...'
            }
          ]
        },
        {
          id: 'conditions',
          name: 'Conditions',
          description: 'Understanding card conditions and grading',
          lessons: [
            {
              id: 'condition-guide',
              title: 'Card Condition Guide',
              description: 'Learn how to assess card condition',
              duration: '25 min',
              difficulty: 'intermediate',
              content: 'Card condition is crucial for determining value...',
              knowledgeCheck: {
                id: 'kc-conditions',
                title: 'Conditions Knowledge Check',
                questions: [
                  {
                    id: 'q1',
                    question: 'What does PSA grading stand for?',
                    options: ['Professional Sports Authentication', 'Personal Sports Assessment', 'Professional Seller Association', 'Public Sports Authority'],
                    correctAnswer: 'Professional Sports Authentication',
                    hint: 'Think about professional grading services'
                  }
                ]
              }
            },
            {
              id: 'grading-scale',
              title: 'Grading Scale Explained',
              description: 'Understanding the 1-10 grading scale',
              duration: '20 min',
              difficulty: 'intermediate',
              content: 'The standard grading scale ranges from 1 to 10...'
            }
          ]
        },
        {
          id: 'imperfections',
          name: 'Imperfections',
          description: 'Identifying and understanding card imperfections',
          lessons: [
            {
              id: 'common-imperfections',
              title: 'Common Card Imperfections',
              description: 'Learn about common defects and flaws',
              duration: '20 min',
              difficulty: 'intermediate',
              content: 'Cards can have various imperfections...',
              knowledgeCheck: {
                id: 'kc-imperfections',
                title: 'Imperfections Quiz',
                questions: [
                  {
                    id: 'q1',
                    question: 'What is a common edge defect in cards?',
                    options: ['Chipping', 'Creasing', 'Wear', 'All of the above'],
                    correctAnswer: 'All of the above',
                    hint: 'Think about how cards can be damaged'
                  }
                ]
              }
            }
          ]
        }
      ]
    },
    valuation: {
      name: 'Valuation & Pricing',
      icon: '💰',
      description: 'Learn about card pricing and value',
      tabs: [
        {
          id: 'pricing-basics',
          name: 'Pricing Basics',
          description: 'Understanding card pricing',
          lessons: [
            {
              id: 'price-factors',
              title: 'Factors Affecting Price',
              description: 'What determines card value',
              duration: '20 min',
              difficulty: 'intermediate',
              content: 'Multiple factors influence card pricing...'
            }
          ]
        }
      ]
    },
    storage: {
      name: 'Storage & Care',
      icon: '🛡️',
      description: 'Proper storage and preservation',
      tabs: [
        {
          id: 'storage-methods',
          name: 'Storage Methods',
          description: 'How to properly store cards',
          lessons: [
            {
              id: 'storage-guide',
              title: 'Card Storage Guide',
              description: 'Best practices for storing cards',
              duration: '15 min',
              difficulty: 'beginner',
              content: 'Proper storage is essential for preservation...'
            }
          ]
        }
      ]
    },
    advanced: {
      name: 'Advanced Topics',
      icon: '🚀',
      description: 'Advanced collecting strategies',
      tabs: [
        {
          id: 'investing',
          name: 'Investment Strategies',
          description: 'Collecting as an investment',
          lessons: [
            {
              id: 'investment-guide',
              title: 'Investment Strategies',
              description: 'How to invest in cards',
              duration: '30 min',
              difficulty: 'advanced',
              content: 'Card collecting can be a viable investment...'
            }
          ]
        }
      ]
    }
  };

  // Get current category
  const currentCategory = categories[activeCategory];
  const currentTab = currentCategory?.tabs.find(t => t.id === activeTab);
  const currentLessons = currentTab?.lessons || [];

  // Filter lessons based on search
  const filteredLessons = currentLessons.filter(lesson =>
    lesson.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lesson.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle lesson completion
  const handleLessonComplete = (lessonId) => {
    setCompletedLessons(prev => {
      if (!prev.includes(lessonId)) {
        return [...prev, lessonId];
      }
      return prev;
    });
  };

  // Calculate progress
  const calculateProgress = () => {
    const totalLessons = Object.values(categories).reduce((sum, cat) => {
      return sum + cat.tabs.reduce((tabSum, tab) => tabSum + tab.lessons.length, 0);
    }, 0);
    return Math.round((completedLessons.length / totalLessons) * 100);
  };

  // Handle knowledge check completion
  const handleKnowledgeCheckComplete = (data) => {
    console.log('Knowledge check completed:', data);
    handleLessonComplete(data.checkId);
  };

  return (
    <div className="learn-hub-reorganized">
      {/* Header */}
      <div className="hub-header">
        <div className="header-content">
          <h1>📚 Learn Hub</h1>
          <p>Master card collecting with our comprehensive educational platform</p>
        </div>
        <div className="header-stats">
          <div className="stat">
            <span className="stat-value">{completedLessons.length}</span>
            <span className="stat-label">Lessons Completed</span>
          </div>
          <div className="stat">
            <span className="stat-value">{calculateProgress()}%</span>
            <span className="stat-label">Progress</span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-section">
        <input
          type="text"
          placeholder="🔍 Search lessons..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="hub-layout">
        {/* Sidebar Navigation */}
        <aside className={`hub-sidebar ${showMobileMenu ? 'open' : ''}`}>
          <div className="sidebar-header">
            <h3>Categories</h3>
            <button 
              className="close-menu"
              onClick={() => setShowMobileMenu(false)}
            >
              ✕
            </button>
          </div>

          <nav className="category-nav">
            {Object.entries(categories).map(([key, category]) => (
              <button
                key={key}
                className={`category-button ${activeCategory === key ? 'active' : ''}`}
                onClick={() => {
                  setActiveCategory(key);
                  setActiveTab(category.tabs[0]?.id);
                  setShowMobileMenu(false);
                }}
              >
                <span className="category-icon">{category.icon}</span>
                <div className="category-text">
                  <span className="category-name">{category.name}</span>
                  <span className="category-desc">{category.description}</span>
                </div>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="hub-main">
          {/* Mobile Menu Toggle */}
          <button 
            className="mobile-menu-toggle"
            onClick={() => setShowMobileMenu(!showMobileMenu)}
          >
            ☰ Categories
          </button>

          {/* Tab Navigation */}
          <div className="tab-navigation">
            {currentCategory?.tabs.map(tab => (
              <button
                key={tab.id}
                className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.name}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="tab-content-area">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="content-section">
                <h2>{currentTab?.name}</h2>
                <p className="tab-description">{currentTab?.description}</p>
                
                <div className="lessons-grid">
                  {filteredLessons.map(lesson => (
                    <div
                      key={lesson.id}
                      className={`lesson-card ${completedLessons.includes(lesson.id) ? 'completed' : ''}`}
                      onClick={() => setSelectedLesson(lesson)}
                    >
                      <div className="lesson-header">
                        <h3>{lesson.title}</h3>
                        {completedLessons.includes(lesson.id) && (
                          <span className="completed-badge">✓</span>
                        )}
                      </div>
                      <p className="lesson-description">{lesson.description}</p>
                      <div className="lesson-meta">
                        <span className="duration">⏱️ {lesson.duration}</span>
                        <span className={`difficulty ${lesson.difficulty}`}>
                          {lesson.difficulty}
                        </span>
                      </div>
                      <button className="view-button">View Lesson →</button>
                    </div>
                  ))}
                </div>

                {filteredLessons.length === 0 && (
                  <div className="no-results">
                    <p>No lessons found matching your search.</p>
                  </div>
                )}
              </div>
            )}

            {/* Lesson Detail View */}
            {selectedLesson && (
              <div className="lesson-detail">
                <button 
                  className="back-button"
                  onClick={() => setSelectedLesson(null)}
                >
                  ← Back to Lessons
                </button>

                <div className="lesson-header-detail">
                  <h2>{selectedLesson.title}</h2>
                  <div className="lesson-meta-detail">
                    <span className="duration">⏱️ {selectedLesson.duration}</span>
                    <span className={`difficulty ${selectedLesson.difficulty}`}>
                      {selectedLesson.difficulty}
                    </span>
                  </div>
                </div>

                <div className="lesson-content">
                  <p>{selectedLesson.content}</p>
                </div>

                {/* Knowledge Check */}
                {selectedLesson.knowledgeCheck && (
                  <div className="knowledge-check-section">
                    <h3>Test Your Knowledge</h3>
                    <KnowledgeCheck
                      checkId={selectedLesson.knowledgeCheck.id}
                      title={selectedLesson.knowledgeCheck.title}
                      description="Complete this quiz to test your understanding"
                      questions={selectedLesson.knowledgeCheck.questions}
                      difficulty={selectedLesson.difficulty}
                      onComplete={handleKnowledgeCheckComplete}
                    />
                  </div>
                )}

                <div className="lesson-actions">
                  <button
                    className="btn-complete"
                    onClick={() => {
                      handleLessonComplete(selectedLesson.id);
                      setSelectedLesson(null);
                    }}
                  >
                    ✓ Mark as Complete
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar - Gamification */}
        <aside className="hub-gamification">
          <GamificationBadges userId="current-user" />
        </aside>
      </div>
    </div>
  );
};

export default LearnHubReorganized;
