/**
 * Accessibility Service
 * Manages accessibility features and WCAG 2.1 AA compliance across the application
 */

import * as accessibilityUtils from '../utils/accessibilityUtils.js';

class AccessibilityService {
  constructor() {
    this.auditResults = null;
    this.contrastIssues = [];
    this.ariaIssues = [];
    this.keyboardIssues = [];
    this.altTextIssues = [];
  }

  /**
   * Initialize accessibility features
   */
  initialize() {
    this.setupSkipLinks();
    this.setupKeyboardNavigation();
    this.setupScreenReaderAnnouncements();
    this.setupFocusManagement();
    this.setupAriaAttributes();
  }

  /**
   * Setup skip links for keyboard navigation
   */
  setupSkipLinks() {
    const mainContent = document.getElementById('main-content') || document.querySelector('main');
    if (mainContent && !document.querySelector('.skip-link')) {
      const skipLink = accessibilityUtils.createSkipLink(
        mainContent.id || 'main-content',
        'Skip to main content'
      );
      document.body.insertBefore(skipLink, document.body.firstChild);
    }
  }

  /**
   * Setup keyboard navigation for common patterns
   */
  setupKeyboardNavigation() {
    // Menu keyboard navigation
    document.addEventListener('keydown', (event) => {
      const target = event.target;
      
      // Handle menu items
      if (target.hasAttribute('role') && target.getAttribute('role') === 'menuitem') {
        const action = accessibilityUtils.handleMenuKeyboard(event);
        
        if (action !== 'none') {
          event.preventDefault();
          
          const menu = target.closest('[role="menu"]');
          if (menu) {
            const items = Array.from(menu.querySelectorAll('[role="menuitem"]'));
            
            switch (action) {
              case 'next':
              case 'prev':
                accessibilityUtils.moveFocus(target, action, items);
                break;
              case 'select':
                target.click();
                break;
              case 'escape':
                target.blur();
                break;
              case 'first':
                items[0]?.focus();
                break;
              case 'last':
                items[items.length - 1]?.focus();
                break;
              default:
                break;
            }
          }
        }
      }
      
      // Handle modal focus trap
      const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (modal && event.key === 'Tab') {
        accessibilityUtils.trapFocus(event, modal);
      }
    });
  }

  /**
   * Setup screen reader announcements
   */
  setupScreenReaderAnnouncements() {
    // Create live region for announcements
    const liveRegion = document.createElement('div');
    liveRegion.id = 'sr-announcements';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    document.body.appendChild(liveRegion);
  }

  /**
   * Setup focus management
   */
  setupFocusManagement() {
    // Restore focus after modal closes
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
        if (modal) {
          const trigger = document.querySelector('[aria-expanded="true"]');
          if (trigger) {
            setTimeout(() => trigger.focus(), 0);
          }
        }
      }
    });
  }

  /**
   * Setup ARIA attributes on common elements
   */
  setupAriaAttributes() {
    // Add ARIA attributes to buttons without text
    document.querySelectorAll('button').forEach(button => {
      if (!button.textContent.trim() && !button.hasAttribute('aria-label')) {
        const title = button.getAttribute('title');
        if (title) {
          button.setAttribute('aria-label', title);
        }
      }
    });

    // Add ARIA attributes to icon-only links
    document.querySelectorAll('a').forEach(link => {
      if (!link.textContent.trim() && !link.hasAttribute('aria-label')) {
        const title = link.getAttribute('title');
        if (title) {
          link.setAttribute('aria-label', title);
        }
      }
    });
  }

  /**
   * Validate color contrast for a pair of colors
   * @param {string} foreground - Foreground color (hex)
   * @param {string} background - Background color (hex)
   * @param {object} options - Options object
   * @returns {object} Validation result
   */
  validateColorContrast(foreground, background, options = {}) {
    return accessibilityUtils.validateColorContrast(foreground, background, options);
  }

  /**
   * Generate ARIA attributes for form fields
   * @param {object} field - Field configuration
   * @returns {object} ARIA attributes
   */
  generateFormAriaAttrs(field) {
    return accessibilityUtils.generateFormAriaAttrs(field);
  }

  /**
   * Generate ARIA attributes for alerts
   * @param {object} alert - Alert configuration
   * @returns {object} ARIA attributes
   */
  generateAlertAriaAttrs(alert) {
    return accessibilityUtils.generateAlertAriaAttrs(alert);
  }

  /**
   * Generate ARIA attributes for modals
   * @param {object} modal - Modal configuration
   * @returns {object} ARIA attributes
   */
  generateModalAriaAttrs(modal) {
    return accessibilityUtils.generateModalAriaAttrs(modal);
  }

  /**
   * Generate alt text for images
   * @param {object} image - Image configuration
   * @returns {string} Alt text
   */
  generateAltText(image) {
    return accessibilityUtils.generateAltText(image);
  }

  /**
   * Validate alt text
   * @param {string} altText - Alt text to validate
   * @param {object} options - Options object
   * @returns {object} Validation result
   */
  validateAltText(altText, options = {}) {
    return accessibilityUtils.validateAltText(altText, options);
  }

  /**
   * Announce message to screen readers
   * @param {string} message - Message to announce
   * @param {string} priority - 'polite' or 'assertive'
   */
  announce(message, priority = 'polite') {
    const liveRegion = document.getElementById('sr-announcements');
    if (liveRegion) {
      liveRegion.setAttribute('aria-live', priority);
      liveRegion.textContent = message;
    }
  }

  /**
   * Perform comprehensive accessibility audit
   * @param {HTMLElement} container - Container to audit (defaults to document)
   * @returns {object} Audit results
   */
  performAudit(container = document) {
    this.auditResults = accessibilityUtils.performAccessibilityAudit(container);
    return this.auditResults;
  }

  /**
   * Get audit results
   * @returns {object} Last audit results
   */
  getAuditResults() {
    return this.auditResults;
  }

  /**
   * Generate accessibility report
   * @returns {string} Formatted report
   */
  generateReport() {
    if (!this.auditResults) {
      return 'No audit performed. Run performAudit() first.';
    }

    const { valid, totalIssues, summary } = this.auditResults;
    
    let report = `
WCAG 2.1 AA Accessibility Audit Report
=====================================

Overall Status: ${valid ? '✓ PASS' : '✗ FAIL'}
Total Issues: ${totalIssues}

Issues by Category:
- Heading Hierarchy: ${summary.headingIssues} issues
- Image Alt Text: ${summary.imageIssues} issues
- Form Labels: ${summary.labelIssues} issues
- Color Contrast: ${summary.contrastIssues} issues

Detailed Issues:
`;

    if (this.auditResults.headings.issues.length > 0) {
      report += '\nHeading Issues:\n';
      this.auditResults.headings.issues.forEach(issue => {
        report += `  - ${issue}\n`;
      });
    }

    if (this.auditResults.images.issues.length > 0) {
      report += '\nImage Alt Text Issues:\n';
      this.auditResults.images.issues.forEach(issue => {
        report += `  - ${issue}\n`;
      });
    }

    if (this.auditResults.labels.issues.length > 0) {
      report += '\nForm Label Issues:\n';
      this.auditResults.labels.issues.forEach(issue => {
        report += `  - ${issue}\n`;
      });
    }

    if (this.auditResults.contrast.issues.length > 0) {
      report += '\nColor Contrast Issues:\n';
      this.auditResults.contrast.issues.forEach(issue => {
        report += `  - ${issue}\n`;
      });
    }

    return report;
  }

  /**
   * Get accessibility compliance score (0-100)
   * @returns {number} Compliance score
   */
  getComplianceScore() {
    if (!this.auditResults) {
      return 0;
    }

    const maxIssues = 100; // Assume max 100 issues for scoring
    const score = Math.max(0, 100 - (this.auditResults.totalIssues / maxIssues * 100));
    return Math.round(score);
  }

  /**
   * Get accessibility recommendations
   * @returns {string[]} Array of recommendations
   */
  getRecommendations() {
    if (!this.auditResults) {
      return [];
    }

    const recommendations = [];

    if (this.auditResults.headings.issues.length > 0) {
      recommendations.push('Fix heading hierarchy to ensure proper document structure');
    }

    if (this.auditResults.images.issues.length > 0) {
      recommendations.push('Add descriptive alt text to all images');
    }

    if (this.auditResults.labels.issues.length > 0) {
      recommendations.push('Associate labels with all form inputs');
    }

    if (this.auditResults.contrast.issues.length > 0) {
      recommendations.push('Improve color contrast ratios to meet WCAG 2.1 AA standards');
    }

    if (recommendations.length === 0) {
      recommendations.push('✓ No accessibility issues found');
    }

    return recommendations;
  }

  /**
   * Export audit results as JSON
   * @returns {string} JSON string
   */
  exportAuditResults() {
    return JSON.stringify(this.auditResults, null, 2);
  }

  /**
   * Export audit results as CSV
   * @returns {string} CSV string
   */
  exportAuditResultsAsCSV() {
    if (!this.auditResults) {
      return '';
    }

    let csv = 'Category,Issue Type,Count,Details\n';

    csv += `Headings,Hierarchy,${this.auditResults.headings.issues.length},"${this.auditResults.headings.issues.join('; ')}"\n`;
    csv += `Images,Alt Text,${this.auditResults.images.issues.length},"${this.auditResults.images.issues.join('; ')}"\n`;
    csv += `Forms,Labels,${this.auditResults.labels.issues.length},"${this.auditResults.labels.issues.join('; ')}"\n`;
    csv += `Colors,Contrast,${this.auditResults.contrast.issues.length},"${this.auditResults.contrast.issues.join('; ')}"\n`;

    return csv;
  }
}

// Export singleton instance
export default new AccessibilityService();
