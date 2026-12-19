/**
 * Law Enforcement Resource Hub Component
 * 
 * Provides comprehensive resource management for law enforcement agencies
 * including training materials, best practices, and resource recommendations.
 */

import React, { useState, useEffect } from 'react';
import './LawEnforcementResourceHub.css';

const LawEnforcementResourceHub = () => {
  const [activeTab, setActiveTab] = useState('library');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Library state
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [types, setTypes] = useState([]);
  const [statistics, setStatistics] = useState(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Training state
  const [trainingCategory, setTrainingCategory] = useState('');
  const [trainingMaterials, setTrainingMaterials] = useState([]);

  // Best practices state
  const [practicesCategory, setPracticesCategory] = useState('');
  const [bestPractices, setBestPractices] = useState([]);

  // Recommendations state
  const [recommendations, setRecommendations] = useState([]);

  // Filter state
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');

  // Add resource state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newResource, setNewResource] = useState({
    title: '',
    description: '',
    category: '',
    resource_type: '',
    url: ''
  });

  // Get auth token
  const getAuthToken = () => {
    return localStorage.getItem('token') || '';
  };

  /**
   * Load resources library
   */
  const loadResources = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedType) params.append('type', selectedType);

      const response = await fetch(
        `http://localhost:3001/api/resources/list?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setResources(result.data.resources);
      } else {
        setError(result.error || 'Failed to load resources');
      }
    } catch (err) {
      setError(err.message || 'Error loading resources');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load categories and types
   */
  const loadMetadata = async () => {
    try {
      const [categoriesRes, typesRes, statsRes] = await Promise.all([
        fetch('http://localhost:3001/api/resources/categories', {
          headers: { 'Authorization': `Bearer ${getAuthToken()}` }
        }),
        fetch('http://localhost:3001/api/resources/types', {
          headers: { 'Authorization': `Bearer ${getAuthToken()}` }
        }),
        fetch('http://localhost:3001/api/resources/statistics', {
          headers: { 'Authorization': `Bearer ${getAuthToken()}` }
        })
      ]);

      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        if (data.ok) setCategories(data.data.categories);
      }

      if (typesRes.ok) {
        const data = await typesRes.json();
        if (data.ok) setTypes(data.data.types);
      }

      if (statsRes.ok) {
        const data = await statsRes.json();
        if (data.ok) setStatistics(data.data.statistics);
      }
    } catch (err) {
      console.error('Error loading metadata:', err);
    }
  };

  /**
   * Search resources
   */
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ q: searchQuery });
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedType) params.append('type', selectedType);

      const response = await fetch(
        `http://localhost:3001/api/resources/search?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setSearchResults(result.data.results);
        setActiveTab('search');
      } else {
        setError(result.error || 'Search failed');
      }
    } catch (err) {
      setError(err.message || 'Error searching resources');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load training materials
   */
  const loadTrainingMaterials = async () => {
    if (!trainingCategory) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `http://localhost:3001/api/resources/training?category=${trainingCategory}`,
        {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setTrainingMaterials(result.data.materials);
      } else {
        setError(result.error || 'Failed to load training materials');
      }
    } catch (err) {
      setError(err.message || 'Error loading training materials');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load best practices
   */
  const loadBestPractices = async () => {
    if (!practicesCategory) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `http://localhost:3001/api/resources/practices?category=${practicesCategory}`,
        {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setBestPractices(result.data.practices);
      } else {
        setError(result.error || 'Failed to load best practices');
      }
    } catch (err) {
      setError(err.message || 'Error loading best practices');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load recommendations
   */
  const loadRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = localStorage.getItem('userId') || 'user_default';
      const params = new URLSearchParams({ user_id: userId });
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedType) params.append('type', selectedType);

      const response = await fetch(
        `http://localhost:3001/api/resources/recommendations?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${getAuthToken()}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setRecommendations(result.data.recommendations);
      } else {
        setError(result.error || 'Failed to load recommendations');
      }
    } catch (err) {
      setError(err.message || 'Error loading recommendations');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Add new resource
   */
  const handleAddResource = async () => {
    if (!newResource.title || !newResource.category || !newResource.resource_type) {
      setError('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch('http://localhost:3001/api/resources/add', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newResource)
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

      const result = await response.json();
      if (result.ok) {
        setNewResource({
          title: '',
          description: '',
          category: '',
          resource_type: '',
          url: ''
        });
        setShowAddForm(false);
        loadResources();
      } else {
        setError(result.error || 'Failed to add resource');
      }
    } catch (err) {
      setError(err.message || 'Error adding resource');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load initial data
  useEffect(() => {
    loadMetadata();
    loadResources();
  }, []);

  /**
   * Render resource library tab
   */
  const renderLibraryTab = () => (
    <div className="tab-content">
      <div className="library-header">
        <h3>Resource Library</h3>
        <button onClick={() => setShowAddForm(!showAddForm)} className="btn-primary">
          {showAddForm ? 'Cancel' : 'Add Resource'}
        </button>
      </div>

      {showAddForm && (
        <div className="add-resource-form">
          <h4>Add New Resource</h4>
          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              value={newResource.title}
              onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
              placeholder="Resource title"
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={newResource.description}
              onChange={(e) => setNewResource({ ...newResource, description: e.target.value })}
              placeholder="Resource description"
              rows="3"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Category *</label>
              <input
                type="text"
                value={newResource.category}
                onChange={(e) => setNewResource({ ...newResource, category: e.target.value })}
                placeholder="e.g., Investigation, Training"
              />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select
                value={newResource.resource_type}
                onChange={(e) => setNewResource({ ...newResource, resource_type: e.target.value })}
              >
                <option value="">Select type</option>
                <option value="training">Training</option>
                <option value="best_practice">Best Practice</option>
                <option value="guide">Guide</option>
                <option value="tool">Tool</option>
                <option value="template">Template</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>URL</label>
            <input
              type="url"
              value={newResource.url}
              onChange={(e) => setNewResource({ ...newResource, url: e.target.value })}
              placeholder="https://example.com"
            />
          </div>
          <button onClick={handleAddResource} className="btn-save">
            Save Resource
          </button>
        </div>
      )}

      <div className="filter-section">
        <div className="filter-group">
          <label>Category:</label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.category} value={cat.category}>
                {cat.category} ({cat.count})
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Type:</label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="">All Types</option>
            {types.map((type) => (
              <option key={type.resource_type} value={type.resource_type}>
                {type.resource_type} ({type.count})
              </option>
            ))}
          </select>
        </div>
        <button onClick={loadResources} className="btn-secondary">
          Filter
        </button>
      </div>

      <div className="resources-grid">
        {resources.map((resource) => (
          <div key={resource.resource_id} className="resource-card">
            <div className="resource-header">
              <h4>{resource.title}</h4>
              <span className="badge">{resource.resource_type}</span>
            </div>
            <p className="resource-category">{resource.category}</p>
            {resource.description && (
              <p className="resource-description">{resource.description}</p>
            )}
            {resource.url && (
              <a href={resource.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                View Resource →
              </a>
            )}
            <p className="resource-date">
              Added: {new Date(resource.created_at).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>

      {resources.length === 0 && !loading && (
        <div className="empty-state">
          <p>No resources found. Try adjusting your filters.</p>
        </div>
      )}
    </div>
  );

  /**
   * Render search tab
   */
  const renderSearchTab = () => (
    <div className="tab-content">
      <div className="search-section">
        <h3>Search Resources</h3>
        <div className="search-bar">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search resources..."
          />
          <button onClick={handleSearch} className="btn-primary">
            Search
          </button>
        </div>
      </div>

      {searchResults.length > 0 && (
        <div className="search-results">
          <h4>Search Results ({searchResults.length})</h4>
          <div className="resources-grid">
            {searchResults.map((resource) => (
              <div key={resource.resource_id} className="resource-card">
                <div className="resource-header">
                  <h4>{resource.title}</h4>
                  <span className="badge">{resource.resource_type}</span>
                </div>
                <p className="resource-category">{resource.category}</p>
                {resource.description && (
                  <p className="resource-description">{resource.description}</p>
                )}
                {resource.url && (
                  <a href={resource.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                    View Resource →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  /**
   * Render training tab
   */
  const renderTrainingTab = () => (
    <div className="tab-content">
      <h3>Training Materials</h3>
      <div className="filter-section">
        <div className="filter-group">
          <label>Select Category:</label>
          <select
            value={trainingCategory}
            onChange={(e) => setTrainingCategory(e.target.value)}
          >
            <option value="">Choose a category</option>
            {categories.map((cat) => (
              <option key={cat.category} value={cat.category}>
                {cat.category}
              </option>
            ))}
          </select>
        </div>
        <button onClick={loadTrainingMaterials} className="btn-primary">
          Load Materials
        </button>
      </div>

      {trainingMaterials.length > 0 && (
        <div className="materials-list">
          <h4>Available Materials</h4>
          <div className="resources-grid">
            {trainingMaterials.map((material) => (
              <div key={material.resource_id} className="resource-card">
                <div className="resource-header">
                  <h4>{material.title}</h4>
                  <span className="badge training">Training</span>
                </div>
                <p className="resource-description">{material.description}</p>
                {material.url && (
                  <a href={material.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                    Access Training →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  /**
   * Render best practices tab
   */
  const renderPracticesTab = () => (
    <div className="tab-content">
      <h3>Best Practices</h3>
      <div className="filter-section">
        <div className="filter-group">
          <label>Select Category:</label>
          <select
            value={practicesCategory}
            onChange={(e) => setPracticesCategory(e.target.value)}
          >
            <option value="">Choose a category</option>
            {categories.map((cat) => (
              <option key={cat.category} value={cat.category}>
                {cat.category}
              </option>
            ))}
          </select>
        </div>
        <button onClick={loadBestPractices} className="btn-primary">
          Load Practices
        </button>
      </div>

      {bestPractices.length > 0 && (
        <div className="practices-list">
          <h4>Available Practices</h4>
          <div className="resources-grid">
            {bestPractices.map((practice) => (
              <div key={practice.resource_id} className="resource-card">
                <div className="resource-header">
                  <h4>{practice.title}</h4>
                  <span className="badge practice">Best Practice</span>
                </div>
                <p className="resource-description">{practice.description}</p>
                {practice.url && (
                  <a href={practice.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                    Read Practice →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  /**
   * Render recommendations tab
   */
  const renderRecommendationsTab = () => (
    <div className="tab-content">
      <h3>Recommended Resources</h3>
      <button onClick={loadRecommendations} className="btn-primary">
        Get Recommendations
      </button>

      {recommendations.length > 0 && (
        <div className="recommendations-list">
          <h4>Top Recommendations ({recommendations.length})</h4>
          <div className="resources-grid">
            {recommendations.map((rec) => (
              <div key={rec.resource_id} className="resource-card recommended">
                <div className="resource-header">
                  <h4>{rec.title}</h4>
                  <span className="badge">{rec.resource_type}</span>
                </div>
                <p className="resource-category">{rec.category}</p>
                <p className="recommendation-reason">💡 {rec.reason}</p>
                <div className="score-bar">
                  <div className="score-fill" style={{ width: `${rec.score}%` }}></div>
                </div>
                {rec.url && (
                  <a href={rec.url} target="_blank" rel="noopener noreferrer" className="resource-link">
                    View Resource →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="resource-hub">
      <div className="header">
        <h1>Law Enforcement Resource Hub</h1>
        <p>Access training materials, best practices, and recommended resources</p>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      {statistics && (
        <div className="statistics-bar">
          <div className="stat-item">
            <span className="stat-label">Total Resources</span>
            <span className="stat-value">{statistics.total_resources}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Categories</span>
            <span className="stat-value">{statistics.total_categories}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Types</span>
            <span className="stat-value">{statistics.total_types}</span>
          </div>
        </div>
      )}

      <div className="tabs">
        <button
          className={`tab-button ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => setActiveTab('library')}
        >
          Resource Library
        </button>
        <button
          className={`tab-button ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          Search
        </button>
        <button
          className={`tab-button ${activeTab === 'training' ? 'active' : ''}`}
          onClick={() => setActiveTab('training')}
        >
          Training
        </button>
        <button
          className={`tab-button ${activeTab === 'practices' ? 'active' : ''}`}
          onClick={() => setActiveTab('practices')}
        >
          Best Practices
        </button>
        <button
          className={`tab-button ${activeTab === 'recommendations' ? 'active' : ''}`}
          onClick={() => setActiveTab('recommendations')}
        >
          Recommendations
        </button>
      </div>

      <div className="tab-container">
        {loading && <div className="loading">Loading...</div>}
        {activeTab === 'library' && renderLibraryTab()}
        {activeTab === 'search' && renderSearchTab()}
        {activeTab === 'training' && renderTrainingTab()}
        {activeTab === 'practices' && renderPracticesTab()}
        {activeTab === 'recommendations' && renderRecommendationsTab()}
      </div>
    </div>
  );
};

export default LawEnforcementResourceHub;
