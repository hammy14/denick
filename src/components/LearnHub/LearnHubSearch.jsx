/**
 * Learn Hub Search Component
 * Task 1624: Learn Hub UX Enhancement - Add search functionality
 * Provides advanced search with filters and suggestions
 */

import React, { useState, useEffect, useRef } from 'react';
import './LearnHubSearch.css';

const LearnHubSearch = ({ onSearch, onFilterChange }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filters, setFilters] = useState({
    difficulty: 'all',
    category: 'all',
    type: 'all'
  });
  const [recentSearches, setRecentSearches] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const searchRef = useRef(null);

  // Sample content for search
  const allContent = [
    { id: 1, title: 'Introduction to Card Collecting', category: 'fundamentals', difficulty: 'beginner', type: 'lesson' },
    { id: 2, title: 'Types of Cards', category: 'fundamentals', difficulty: 'beginner', type: 'lesson' },
    { id: 3, title: 'Card Condition Guide', category: 'conditions', difficulty: 'intermediate', type: 'lesson' },
    { id: 4, title: 'Grading Scale Explained', category: 'conditions', difficulty: 'intermediate', type: 'lesson' },
    { id: 5, title: 'Common Card Imperfections', category: 'imperfections', difficulty: 'intermediate', type: 'lesson' },
    { id: 6, title: 'Factors Affecting Price', category: 'valuation', difficulty: 'intermediate', type: 'lesson' },
    { id: 7, title: 'Card Storage Guide', category: 'storage', difficulty: 'beginner', type: 'lesson' },
    { id: 8, title: 'Investment Strategies', category: 'advanced', difficulty: 'advanced', type: 'lesson' },
    { id: 9, title: 'Collecting 101 Quiz', category: 'fundamentals', difficulty: 'beginner', type: 'quiz' },
    { id: 10, title: 'Conditions Knowledge Check', category: 'conditions', difficulty: 'intermediate', type: 'quiz' }
  ];

  // Handle search input
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (query.length > 0) {
      // Generate suggestions
      const filtered = allContent.filter(item =>
        item.title.toLowerCase().includes(query.toLowerCase())
      );
      setSuggestions(filtered.slice(0, 5));
      setShowSuggestions(true);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion.title);
    setShowSuggestions(false);
    addToRecentSearches(suggestion.title);
    if (onSearch) {
      onSearch(suggestion.title, filters);
    }
  };

  // Handle search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      addToRecentSearches(searchQuery);
      if (onSearch) {
        onSearch(searchQuery, filters);
      }
      setShowSuggestions(false);
    }
  };

  // Add to recent searches
  const addToRecentSearches = (query) => {
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s !== query);
      return [query, ...filtered].slice(0, 5);
    });
  };

  // Handle filter change
  const handleFilterChange = (filterName, value) => {
    const newFilters = { ...filters, [filterName]: value };
    setFilters(newFilters);
    if (onFilterChange) {
      onFilterChange(newFilters);
    }
  };

  // Clear search
  const handleClearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="learn-hub-search">
      <div className="search-container" ref={searchRef}>
        <form onSubmit={handleSearchSubmit} className="search-form">
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search lessons, quizzes, topics..."
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => searchQuery && setShowSuggestions(true)}
              className="search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="clear-button"
              >
                ✕
              </button>
            )}
          </div>

          <button type="submit" className="search-button">
            Search
          </button>

          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="filter-toggle"
          >
            ⚙️ Filters
          </button>
        </form>

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="suggestions-dropdown">
            <div className="suggestions-header">Suggestions</div>
            <ul className="suggestions-list">
              {suggestions.map(suggestion => (
                <li key={suggestion.id}>
                  <button
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="suggestion-item"
                  >
                    <span className="suggestion-icon">
                      {suggestion.type === 'quiz' ? '📝' : '📚'}
                    </span>
                    <div className="suggestion-content">
                      <span className="suggestion-title">{suggestion.title}</span>
                      <span className="suggestion-meta">
                        {suggestion.category} • {suggestion.difficulty}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recent Searches */}
        {!searchQuery && recentSearches.length > 0 && !showSuggestions && (
          <div className="recent-searches">
            <div className="recent-header">Recent Searches</div>
            <div className="recent-list">
              {recentSearches.map((search, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSearchQuery(search);
                    if (onSearch) {
                      onSearch(search, filters);
                    }
                  }}
                  className="recent-item"
                >
                  🕐 {search}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-header">
            <h3>Filters</h3>
            <button
              type="button"
              onClick={() => setShowFilters(false)}
              className="close-filters"
            >
              ✕
            </button>
          </div>

          <div className="filter-group">
            <label className="filter-label">Difficulty Level</label>
            <select
              value={filters.difficulty}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Categories</option>
              <option value="fundamentals">Fundamentals</option>
              <option value="conditions">Conditions</option>
              <option value="imperfections">Imperfections</option>
              <option value="valuation">Valuation</option>
              <option value="storage">Storage</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Content Type</label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="filter-select"
            >
              <option value="all">All Types</option>
              <option value="lesson">Lessons</option>
              <option value="quiz">Quizzes</option>
              <option value="guide">Guides</option>
            </select>
          </div>

          <div className="filter-actions">
            <button
              type="button"
              onClick={() => {
                setFilters({ difficulty: 'all', category: 'all', type: 'all' });
                if (onFilterChange) {
                  onFilterChange({ difficulty: 'all', category: 'all', type: 'all' });
                }
              }}
              className="reset-filters"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* Search Tips */}
      <div className="search-tips">
        <div className="tips-content">
          <span className="tips-icon">💡</span>
          <div className="tips-text">
            <strong>Search Tips:</strong> Use keywords like "grading", "storage", or "investment" to find relevant content quickly.
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnHubSearch;
