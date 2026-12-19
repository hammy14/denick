/**
 * Research Paper Library Component
 * Displays research papers with search, filtering, and citation management
 */

import React, { useState, useEffect } from 'react';
import './ResearchPaperLibrary.css';

const ResearchPaperLibrary = () => {
  const [activeTab, setActiveTab] = useState('search');
  const [papers, setPapers] = useState([]);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [citations, setCitations] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    author: '',
    year: '',
    sort: 'date_desc'
  });
  const [stats, setStats] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [authorProfile, setAuthorProfile] = useState(null);
  const [pagination, setPagination] = useState({
    limit: 50,
    offset: 0,
    total: 0
  });

  // Fetch papers
  const fetchPapers = async (query = '', newFilters = filters) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      let url = '/api/research/papers?';
      url += `limit=${pagination.limit}&offset=${pagination.offset}`;
      url += `&sort=${newFilters.sort}`;
      if (newFilters.author) url += `&author=${encodeURIComponent(newFilters.author)}`;
      if (newFilters.year) url += `&year=${newFilters.year}`;

      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch papers');
      const data = await response.json();
      setPapers(data.data.papers);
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

  // Search papers
  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `/api/research/search?q=${encodeURIComponent(searchQuery)}&limit=${pagination.limit}&offset=${pagination.offset}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      setPapers(data.data.papers);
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

  // Get paper details and citations
  const handleSelectPaper = async (paperId) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');

      // Fetch paper details
      const paperResponse = await fetch(`/api/research/papers/${paperId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!paperResponse.ok) throw new Error('Failed to fetch paper');
      const paperData = await paperResponse.json();
      setSelectedPaper(paperData.data);

      // Fetch citations
      const citationResponse = await fetch(`/api/research/citations/${paperId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!citationResponse.ok) throw new Error('Failed to fetch citations');
      const citationData = await citationResponse.json();
      setCitations(citationData.data.citations);

      // Fetch recommendations
      const recResponse = await fetch(`/api/research/recommendations/${paperId}?limit=5`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!recResponse.ok) throw new Error('Failed to fetch recommendations');
      const recData = await recResponse.json();
      setRecommendations(recData.data.recommendations);

      setActiveTab('details');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/research/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data.data);
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch author profile
  const handleSearchAuthor = async (authorName) => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/research/authors/${encodeURIComponent(authorName)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Author not found');
      const data = await response.json();
      setAuthorProfile(data.data);
      setActiveTab('author');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Export papers
  const handleExport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/research/export', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Export failed');
      const csv = await response.text();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'research_papers.csv';
      a.click();
    } catch (err) {
      setError(err.message);
    }
  };

  // Copy citation to clipboard
  const copyCitation = (format) => {
    if (citations && citations[format]) {
      navigator.clipboard.writeText(citations[format]);
      alert(`${format.toUpperCase()} citation copied to clipboard`);
    }
  };

  // Initial load
  useEffect(() => {
    fetchPapers();
    fetchStats();
  }, []);

  return (
    <div className="research-paper-library">
      <div className="library-header">
        <h1>Research Paper Library</h1>
        <p>Search, discover, and manage academic research papers</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="library-tabs">
        <button
          className={`tab-button ${activeTab === 'search' ? 'active' : ''}`}
          onClick={() => setActiveTab('search')}
        >
          Search Papers
        </button>
        <button
          className={`tab-button ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
          disabled={!selectedPaper}
        >
          Paper Details
        </button>
        <button
          className={`tab-button ${activeTab === 'author' ? 'active' : ''}`}
          onClick={() => setActiveTab('author')}
          disabled={!authorProfile}
        >
          Author Profile
        </button>
        <button
          className={`tab-button ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          Statistics
        </button>
      </div>

      {/* Search Tab */}
      {activeTab === 'search' && (
        <div className="tab-content">
          <div className="search-section">
            <form onSubmit={handleSearch} className="search-form">
              <input
                type="text"
                placeholder="Search papers by title, keywords, or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input"
              />
              <button type="submit" className="search-button">Search</button>
            </form>

            <div className="filters">
              <input
                type="text"
                placeholder="Filter by author..."
                value={filters.author}
                onChange={(e) => {
                  const newFilters = { ...filters, author: e.target.value };
                  setFilters(newFilters);
                  fetchPapers(searchQuery, newFilters);
                }}
                className="filter-input"
              />
              <input
                type="number"
                placeholder="Filter by year..."
                value={filters.year}
                onChange={(e) => {
                  const newFilters = { ...filters, year: e.target.value };
                  setFilters(newFilters);
                  fetchPapers(searchQuery, newFilters);
                }}
                className="filter-input"
              />
              <select
                value={filters.sort}
                onChange={(e) => {
                  const newFilters = { ...filters, sort: e.target.value };
                  setFilters(newFilters);
                  fetchPapers(searchQuery, newFilters);
                }}
                className="filter-select"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="citations_desc">Most Cited</option>
                <option value="title_asc">Title (A-Z)</option>
              </select>
              <button onClick={handleExport} className="export-button">Export CSV</button>
            </div>
          </div>

          {loading && <div className="loading">Loading papers...</div>}

          <div className="papers-list">
            {papers.map(paper => (
              <div key={paper.paper_id} className="paper-card">
                <div className="paper-header">
                  <h3>{paper.title}</h3>
                  <span className="citation-count">{paper.citation_count || 0} citations</span>
                </div>
                <p className="paper-authors">{paper.authors}</p>
                <p className="paper-journal">{paper.journal} • {new Date(paper.publication_date).getFullYear()}</p>
                <p className="paper-abstract">{paper.abstract?.substring(0, 200)}...</p>
                <div className="paper-actions">
                  <button
                    onClick={() => handleSelectPaper(paper.paper_id)}
                    className="view-button"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => handleSearchAuthor(paper.authors.split(',')[0].trim())}
                    className="author-button"
                  >
                    View Author
                  </button>
                </div>
              </div>
            ))}
          </div>

          {papers.length === 0 && !loading && (
            <div className="no-results">No papers found. Try a different search.</div>
          )}

          <div className="pagination">
            <button
              onClick={() => {
                setPagination(prev => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }));
                fetchPapers(searchQuery);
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
                fetchPapers(searchQuery);
              }}
              disabled={pagination.offset + pagination.limit >= pagination.total}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Paper Details Tab */}
      {activeTab === 'details' && selectedPaper && (
        <div className="tab-content">
          <div className="paper-details">
            <h2>{selectedPaper.title}</h2>
            <p className="authors">{selectedPaper.authors}</p>
            <p className="journal-info">
              {selectedPaper.journal} • Vol. {selectedPaper.volume} • Issue {selectedPaper.issue} • {new Date(selectedPaper.publication_date).getFullYear()}
            </p>

            <div className="abstract-section">
              <h3>Abstract</h3>
              <p>{selectedPaper.abstract}</p>
            </div>

            <div className="metadata">
              <div className="meta-item">
                <strong>DOI:</strong> <a href={`https://doi.org/${selectedPaper.doi}`} target="_blank" rel="noopener noreferrer">{selectedPaper.doi}</a>
              </div>
              <div className="meta-item">
                <strong>Pages:</strong> {selectedPaper.pages}
              </div>
              <div className="meta-item">
                <strong>Citations:</strong> {selectedPaper.citation_count || 0}
              </div>
              <div className="meta-item">
                <strong>Keywords:</strong> {selectedPaper.keywords}
              </div>
            </div>

            {citations && (
              <div className="citations-section">
                <h3>Citation Formats</h3>
                <div className="citation-formats">
                  {Object.entries(citations).map(([format, citation]) => (
                    <div key={format} className="citation-format">
                      <h4>{format.toUpperCase()}</h4>
                      <pre>{citation}</pre>
                      <button onClick={() => copyCitation(format)} className="copy-button">
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recommendations.length > 0 && (
              <div className="recommendations-section">
                <h3>Related Papers</h3>
                <div className="recommendations-list">
                  {recommendations.map(rec => (
                    <div key={rec.paper_id} className="recommendation-item">
                      <h4>{rec.title}</h4>
                      <p>{rec.authors}</p>
                      <button
                        onClick={() => handleSelectPaper(rec.paper_id)}
                        className="view-button"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Author Profile Tab */}
      {activeTab === 'author' && authorProfile && (
        <div className="tab-content">
          <div className="author-profile">
            <h2>{authorProfile.author_name}</h2>
            <div className="author-stats">
              <div className="stat">
                <strong>{authorProfile.total_papers}</strong>
                <span>Total Papers</span>
              </div>
              <div className="stat">
                <strong>{authorProfile.total_citations}</strong>
                <span>Total Citations</span>
              </div>
              <div className="stat">
                <strong>{authorProfile.avg_citations.toFixed(1)}</strong>
                <span>Avg Citations</span>
              </div>
            </div>

            <div className="author-section">
              <h3>Journals</h3>
              <div className="journals-list">
                {authorProfile.journals.map(journal => (
                  <span key={journal} className="journal-tag">{journal}</span>
                ))}
              </div>
            </div>

            <div className="author-section">
              <h3>Keywords</h3>
              <div className="keywords-list">
                {authorProfile.keywords.slice(0, 20).map(keyword => (
                  <span key={keyword} className="keyword-tag">{keyword}</span>
                ))}
              </div>
            </div>

            <div className="author-section">
              <h3>Publications</h3>
              <div className="publications-list">
                {authorProfile.papers.map(paper => (
                  <div key={paper.paper_id} className="publication-item">
                    <h4>{paper.title}</h4>
                    <p>{paper.journal} • {new Date(paper.publication_date).getFullYear()}</p>
                    <button
                      onClick={() => handleSelectPaper(paper.paper_id)}
                      className="view-button"
                    >
                      View Paper
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Tab */}
      {activeTab === 'stats' && stats && (
        <div className="tab-content">
          <div className="statistics">
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Papers</h3>
                <p className="stat-value">{stats.total_papers}</p>
              </div>
              <div className="stat-card">
                <h3>Published</h3>
                <p className="stat-value">{stats.by_status?.published || 0}</p>
              </div>
              <div className="stat-card">
                <h3>Pending Review</h3>
                <p className="stat-value">{stats.by_status?.pending || 0}</p>
              </div>
              <div className="stat-card">
                <h3>Avg Citations</h3>
                <p className="stat-value">{stats.avg_citations?.toFixed(1) || 0}</p>
              </div>
            </div>

            <div className="stats-section">
              <h3>Most Cited Papers</h3>
              <div className="most-cited-list">
                {stats.most_cited?.map((paper, idx) => (
                  <div key={paper.paper_id} className="cited-item">
                    <span className="rank">#{idx + 1}</span>
                    <div className="cited-info">
                      <h4>{paper.title}</h4>
                      <p>{paper.citation_count} citations</p>
                    </div>
                    <button
                      onClick={() => handleSelectPaper(paper.paper_id)}
                      className="view-button"
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="stats-section">
              <h3>Papers by Year</h3>
              <div className="year-stats">
                {stats.by_year?.map(year => (
                  <div key={year.year} className="year-item">
                    <span className="year">{year.year}</span>
                    <div className="bar" style={{ width: `${(year.count / Math.max(...stats.by_year.map(y => y.count))) * 100}%` }}></div>
                    <span className="count">{year.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResearchPaperLibrary;
