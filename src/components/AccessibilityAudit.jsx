/**
 * Accessibility Audit Component
 * Displays accessibility audit results and recommendations
 */

import React, { useState, useEffect } from 'react';
import accessibilityService from '../services/accessibilityService';
import '../styles/AccessibilityAudit.css';

const AccessibilityAudit = ({ containerSelector = 'body' }) => {
  const [auditResults, setAuditResults] = useState(null);
  const [complianceScore, setComplianceScore] = useState(0);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedSections, setExpandedSections] = useState({});

  /**
   * Run accessibility audit
   */
  const runAudit = () => {
    setLoading(true);
    try {
      const container = document.querySelector(containerSelector) || document;
      const results = accessibilityService.performAudit(container);
      setAuditResults(results);
      setComplianceScore(accessibilityService.getComplianceScore());
      setRecommendations(accessibilityService.getRecommendations());
    } catch (error) {
      console.error('Audit error:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Export audit results
   */
  const exportResults = (format = 'json') => {
    let content, filename, type;

    if (format === 'json') {
      content = accessibilityService.exportAuditResults();
      filename = 'accessibility-audit.json';
      type = 'application/json';
    } else if (format === 'csv') {
      content = accessibilityService.exportAuditResultsAsCSV();
      filename = 'accessibility-audit.csv';
      type = 'text/csv';
    } else if (format === 'text') {
      content = accessibilityService.generateReport();
      filename = 'accessibility-audit.txt';
      type = 'text/plain';
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  /**
   * Toggle section expansion
   */
  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  /**
   * Get status badge
   */
  const getStatusBadge = (valid) => {
    return valid ? (
      <span className="status-badge status-pass">✓ PASS</span>
    ) : (
      <span className="status-badge status-fail">✗ FAIL</span>
    );
  };

  /**
   * Get score color
   */
  const getScoreColor = (score) => {
    if (score >= 90) return 'score-excellent';
    if (score >= 80) return 'score-good';
    if (score >= 70) return 'score-fair';
    return 'score-poor';
  };

  if (!auditResults) {
    return (
      <div className="accessibility-audit">
        <div className="audit-header">
          <h2>WCAG 2.1 AA Accessibility Audit</h2>
          <p>Run an accessibility audit to check for WCAG 2.1 AA compliance issues</p>
        </div>
        <button 
          className="audit-button"
          onClick={runAudit}
          disabled={loading}
          aria-label="Run accessibility audit"
        >
          {loading ? 'Running Audit...' : 'Run Audit'}
        </button>
      </div>
    );
  }

  return (
    <div className="accessibility-audit">
      <div className="audit-header">
        <h2>WCAG 2.1 AA Accessibility Audit Results</h2>
        <div className="audit-summary">
          <div className={`compliance-score ${getScoreColor(complianceScore)}`}>
            <div className="score-value">{complianceScore}</div>
            <div className="score-label">Compliance Score</div>
          </div>
          <div className="audit-status">
            <div className="status-item">
              {getStatusBadge(auditResults.valid)}
              <span className="status-text">
                {auditResults.valid ? 'Compliant' : 'Issues Found'}
              </span>
            </div>
            <div className="status-item">
              <span className="issue-count">{auditResults.totalIssues}</span>
              <span className="issue-label">Total Issues</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="audit-section recommendations">
          <h3>Recommendations</h3>
          <ul className="recommendation-list">
            {recommendations.map((rec, index) => (
              <li key={index} className={rec.includes('✓') ? 'success' : 'action'}>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Heading Hierarchy */}
      <div className="audit-section">
        <button
          className="section-header"
          onClick={() => toggleSection('headings')}
          aria-expanded={expandedSections.headings}
          aria-label={`Heading hierarchy audit: ${auditResults.headings.issues.length} issues`}
        >
          <span className="section-title">
            Heading Hierarchy
            {getStatusBadge(auditResults.headings.valid)}
          </span>
          <span className="issue-badge">{auditResults.headings.issues.length}</span>
        </button>
        {expandedSections.headings && (
          <div className="section-content">
            <p className="section-info">
              Found {auditResults.headings.headingCount} headings
            </p>
            {auditResults.headings.issues.length > 0 ? (
              <ul className="issue-list">
                {auditResults.headings.issues.map((issue, index) => (
                  <li key={index} className="issue-item">{issue}</li>
                ))}
              </ul>
            ) : (
              <p className="success-message">✓ Heading hierarchy is correct</p>
            )}
            {auditResults.headings.headings.length > 0 && (
              <div className="heading-structure">
                <h4>Heading Structure:</h4>
                <ul>
                  {auditResults.headings.headings.map((h, index) => (
                    <li key={index} className={`heading-${h.level.toLowerCase()}`}>
                      {h.level}: {h.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Image Alt Text */}
      <div className="audit-section">
        <button
          className="section-header"
          onClick={() => toggleSection('images')}
          aria-expanded={expandedSections.images}
          aria-label={`Image alt text audit: ${auditResults.images.issues.length} issues`}
        >
          <span className="section-title">
            Image Alt Text
            {getStatusBadge(auditResults.images.valid)}
          </span>
          <span className="issue-badge">{auditResults.images.issues.length}</span>
        </button>
        {expandedSections.images && (
          <div className="section-content">
            <p className="section-info">
              Found {auditResults.images.imageCount} images, {auditResults.images.missingAltCount} missing alt text
            </p>
            {auditResults.images.issues.length > 0 ? (
              <ul className="issue-list">
                {auditResults.images.issues.map((issue, index) => (
                  <li key={index} className="issue-item">{issue}</li>
                ))}
              </ul>
            ) : (
              <p className="success-message">✓ All images have alt text</p>
            )}
          </div>
        )}
      </div>

      {/* Form Labels */}
      <div className="audit-section">
        <button
          className="section-header"
          onClick={() => toggleSection('labels')}
          aria-expanded={expandedSections.labels}
          aria-label={`Form label audit: ${auditResults.labels.issues.length} issues`}
        >
          <span className="section-title">
            Form Labels
            {getStatusBadge(auditResults.labels.valid)}
          </span>
          <span className="issue-badge">{auditResults.labels.issues.length}</span>
        </button>
        {expandedSections.labels && (
          <div className="section-content">
            <p className="section-info">
              Found {auditResults.labels.inputCount} form inputs, {auditResults.labels.missingLabelCount} missing labels
            </p>
            {auditResults.labels.issues.length > 0 ? (
              <ul className="issue-list">
                {auditResults.labels.issues.map((issue, index) => (
                  <li key={index} className="issue-item">{issue}</li>
                ))}
              </ul>
            ) : (
              <p className="success-message">✓ All form inputs have labels</p>
            )}
          </div>
        )}
      </div>

      {/* Color Contrast */}
      <div className="audit-section">
        <button
          className="section-header"
          onClick={() => toggleSection('contrast')}
          aria-expanded={expandedSections.contrast}
          aria-label={`Color contrast audit: ${auditResults.contrast.issues.length} issues`}
        >
          <span className="section-title">
            Color Contrast
            {getStatusBadge(auditResults.contrast.valid)}
          </span>
          <span className="issue-badge">{auditResults.contrast.issues.length}</span>
        </button>
        {expandedSections.contrast && (
          <div className="section-content">
            <p className="section-info">
              Checked {auditResults.contrast.elementCount} text elements, {auditResults.contrast.lowContrastCount} with low contrast
            </p>
            {auditResults.contrast.issues.length > 0 ? (
              <ul className="issue-list">
                {auditResults.contrast.issues.map((issue, index) => (
                  <li key={index} className="issue-item">{issue}</li>
                ))}
              </ul>
            ) : (
              <p className="success-message">✓ All text has sufficient contrast</p>
            )}
          </div>
        )}
      </div>

      {/* Export Options */}
      <div className="audit-footer">
        <button
          className="export-button"
          onClick={() => exportResults('json')}
          aria-label="Export audit results as JSON"
        >
          Export JSON
        </button>
        <button
          className="export-button"
          onClick={() => exportResults('csv')}
          aria-label="Export audit results as CSV"
        >
          Export CSV
        </button>
        <button
          className="export-button"
          onClick={() => exportResults('text')}
          aria-label="Export audit results as text"
        >
          Export Report
        </button>
        <button
          className="audit-button"
          onClick={runAudit}
          disabled={loading}
          aria-label="Re-run accessibility audit"
        >
          {loading ? 'Running Audit...' : 'Re-run Audit'}
        </button>
      </div>
    </div>
  );
};

export default AccessibilityAudit;
