/**
 * Accessibility Utilities for WCAG 2.1 AA Compliance
 * Provides helpers for color contrast, ARIA labels, keyboard navigation, and alt text management
 */

/**
 * Color Contrast Utilities
 * Ensures WCAG 2.1 AA compliance for color contrast ratios
 */

/**
 * Convert hex color to RGB
 * @param {string} hex - Hex color code (e.g., '#FFFFFF')
 * @returns {object} RGB object with r, g, b properties
 */
export const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

/**
 * Calculate relative luminance of a color
 * @param {object} rgb - RGB object with r, g, b properties
 * @returns {number} Relative luminance value (0-1)
 */
export const calculateLuminance = (rgb) => {
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(val => {
    val = val / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Calculate contrast ratio between two colors
 * @param {string} color1 - First color (hex)
 * @param {string} color2 - Second color (hex)
 * @returns {number} Contrast ratio (1-21)
 */
export const calculateContrastRatio = (color1, color2) => {
  const rgb1 = hexToRgb(color1);
  const rgb2 = hexToRgb(color2);
  
  if (!rgb1 || !rgb2) return null;
  
  const lum1 = calculateLuminance(rgb1);
  const lum2 = calculateLuminance(rgb2);
  
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Check if contrast ratio meets WCAG 2.1 AA standards
 * @param {number} ratio - Contrast ratio
 * @param {string} level - 'AA' (4.5:1 for normal, 3:1 for large) or 'AAA' (7:1 for normal, 4.5:1 for large)
 * @param {boolean} isLargeText - Whether text is large (18pt+ or 14pt+ bold)
 * @returns {boolean} True if meets standard
 */
export const meetsContrastStandard = (ratio, level = 'AA', isLargeText = false) => {
  if (level === 'AAA') {
    return isLargeText ? ratio >= 4.5 : ratio >= 7;
  }
  // AA level
  return isLargeText ? ratio >= 3 : ratio >= 4.5;
};

/**
 * Validate color contrast for a pair of colors
 * @param {string} foreground - Foreground color (hex)
 * @param {string} background - Background color (hex)
 * @param {object} options - Options object
 * @returns {object} Validation result with ratio and compliance status
 */
export const validateColorContrast = (foreground, background, options = {}) => {
  const { level = 'AA', isLargeText = false } = options;
  const ratio = calculateContrastRatio(foreground, background);
  
  if (!ratio) {
    return { valid: false, error: 'Invalid color format' };
  }
  
  const meets = meetsContrastStandard(ratio, level, isLargeText);
  
  return {
    valid: meets,
    ratio: ratio.toFixed(2),
    level,
    isLargeText,
    required: isLargeText ? (level === 'AAA' ? 4.5 : 3) : (level === 'AAA' ? 7 : 4.5),
    message: meets 
      ? `✓ Contrast ratio ${ratio.toFixed(2)}:1 meets WCAG 2.1 ${level} standard`
      : `✗ Contrast ratio ${ratio.toFixed(2)}:1 does not meet WCAG 2.1 ${level} standard (required: ${isLargeText ? (level === 'AAA' ? 4.5 : 3) : (level === 'AAA' ? 7 : 4.5)}:1)`
  };
};

/**
 * ARIA Label Utilities
 * Provides helpers for adding ARIA labels and attributes
 */

/**
 * Generate ARIA label for interactive elements
 * @param {string} label - The label text
 * @param {string} type - Element type (button, link, input, etc.)
 * @returns {object} ARIA attributes object
 */
export const generateAriaLabel = (label, type = 'button') => {
  const ariaAttrs = {
    'aria-label': label
  };
  
  // Add additional attributes based on type
  switch (type) {
    case 'button':
      ariaAttrs['role'] = 'button';
      break;
    case 'link':
      ariaAttrs['role'] = 'link';
      break;
    case 'input':
      ariaAttrs['aria-required'] = 'false';
      break;
    case 'checkbox':
      ariaAttrs['role'] = 'checkbox';
      ariaAttrs['aria-checked'] = 'false';
      break;
    case 'radio':
      ariaAttrs['role'] = 'radio';
      ariaAttrs['aria-checked'] = 'false';
      break;
    default:
      break;
  }
  
  return ariaAttrs;
};

/**
 * Generate ARIA attributes for form fields
 * @param {object} field - Field configuration
 * @returns {object} ARIA attributes object
 */
export const generateFormAriaAttrs = (field) => {
  const {
    id,
    label,
    required = false,
    disabled = false,
    invalid = false,
    errorMessage = '',
    helperText = ''
  } = field;
  
  const ariaAttrs = {
    'aria-label': label,
    'aria-required': required ? 'true' : 'false',
    'aria-disabled': disabled ? 'true' : 'false'
  };
  
  if (invalid) {
    ariaAttrs['aria-invalid'] = 'true';
    if (errorMessage) {
      ariaAttrs['aria-describedby'] = `${id}-error`;
    }
  }
  
  if (helperText) {
    ariaAttrs['aria-describedby'] = `${id}-helper`;
  }
  
  return ariaAttrs;
};

/**
 * Generate ARIA attributes for alerts and notifications
 * @param {object} alert - Alert configuration
 * @returns {object} ARIA attributes object
 */
export const generateAlertAriaAttrs = (alert) => {
  const {
    type = 'info', // 'info', 'success', 'warning', 'error'
    live = 'polite', // 'polite', 'assertive'
    atomic = true,
    relevant = 'additions text'
  } = alert;
  
  return {
    'role': 'alert',
    'aria-live': live,
    'aria-atomic': atomic ? 'true' : 'false',
    'aria-relevant': relevant
  };
};

/**
 * Generate ARIA attributes for modal dialogs
 * @param {object} modal - Modal configuration
 * @returns {object} ARIA attributes object
 */
export const generateModalAriaAttrs = (modal) => {
  const {
    id,
    title,
    labelledBy = `${id}-title`,
    describedBy = `${id}-description`
  } = modal;
  
  return {
    'role': 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy
  };
};

/**
 * Keyboard Navigation Utilities
 * Provides helpers for keyboard event handling and focus management
 */

/**
 * Handle keyboard navigation for menu items
 * @param {KeyboardEvent} event - Keyboard event
 * @param {object} options - Options object
 * @returns {string} Action to perform ('next', 'prev', 'select', 'escape', 'none')
 */
export const handleMenuKeyboard = (event, options = {}) => {
  const { vertical = true } = options;
  
  switch (event.key) {
    case 'ArrowDown':
      return vertical ? 'next' : 'none';
    case 'ArrowUp':
      return vertical ? 'prev' : 'none';
    case 'ArrowRight':
      return !vertical ? 'next' : 'none';
    case 'ArrowLeft':
      return !vertical ? 'prev' : 'none';
    case 'Enter':
    case ' ':
      return 'select';
    case 'Escape':
      return 'escape';
    case 'Home':
      return 'first';
    case 'End':
      return 'last';
    default:
      return 'none';
  }
};

/**
 * Move focus to next/previous element
 * @param {HTMLElement} currentElement - Current focused element
 * @param {string} direction - 'next' or 'prev'
 * @param {HTMLElement[]} elements - Array of focusable elements
 */
export const moveFocus = (currentElement, direction, elements) => {
  const currentIndex = elements.indexOf(currentElement);
  let nextIndex;
  
  if (direction === 'next') {
    nextIndex = (currentIndex + 1) % elements.length;
  } else {
    nextIndex = currentIndex === 0 ? elements.length - 1 : currentIndex - 1;
  }
  
  elements[nextIndex]?.focus();
};

/**
 * Get all focusable elements within a container
 * @param {HTMLElement} container - Container element
 * @returns {HTMLElement[]} Array of focusable elements
 */
export const getFocusableElements = (container) => {
  const focusableSelectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(',');
  
  return Array.from(container.querySelectorAll(focusableSelectors));
};

/**
 * Trap focus within a container (for modals)
 * @param {KeyboardEvent} event - Keyboard event
 * @param {HTMLElement} container - Container element
 */
export const trapFocus = (event, container) => {
  if (event.key !== 'Tab') return;
  
  const focusableElements = getFocusableElements(container);
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  
  if (event.shiftKey) {
    if (document.activeElement === firstElement) {
      event.preventDefault();
      lastElement?.focus();
    }
  } else {
    if (document.activeElement === lastElement) {
      event.preventDefault();
      firstElement?.focus();
    }
  }
};

/**
 * Alt Text and Image Utilities
 * Provides helpers for managing alt text and image accessibility
 */

/**
 * Generate alt text for different image types
 * @param {object} image - Image configuration
 * @returns {string} Alt text
 */
export const generateAltText = (image) => {
  const {
    type = 'decorative', // 'decorative', 'informative', 'functional', 'complex'
    description = '',
    context = '',
    title = ''
  } = image;
  
  switch (type) {
    case 'decorative':
      return ''; // Decorative images should have empty alt text
    case 'informative':
      return description || title || 'Image';
    case 'functional':
      return `Button: ${description || title}`;
    case 'complex':
      return `${description || title}. See page content for detailed description.`;
    default:
      return description || title || 'Image';
  }
};

/**
 * Validate alt text
 * @param {string} altText - Alt text to validate
 * @param {object} options - Options object
 * @returns {object} Validation result
 */
export const validateAltText = (altText, options = {}) => {
  const {
    minLength = 5,
    maxLength = 125,
    allowEmpty = false
  } = options;
  
  const issues = [];
  
  if (!altText && !allowEmpty) {
    issues.push('Alt text is required');
  }
  
  if (altText && altText.length < minLength) {
    issues.push(`Alt text should be at least ${minLength} characters`);
  }
  
  if (altText && altText.length > maxLength) {
    issues.push(`Alt text should not exceed ${maxLength} characters`);
  }
  
  if (altText && /^image|^photo|^picture/i.test(altText)) {
    issues.push('Avoid starting alt text with "image", "photo", or "picture"');
  }
  
  return {
    valid: issues.length === 0,
    issues,
    length: altText?.length || 0,
    message: issues.length === 0 
      ? '✓ Alt text is valid'
      : `✗ Alt text issues: ${issues.join('; ')}`
  };
};

/**
 * Screen Reader Utilities
 * Provides helpers for screen reader announcements and testing
 */

/**
 * Create an announcement for screen readers
 * @param {string} message - Message to announce
 * @param {string} priority - 'polite' or 'assertive'
 */
export const announceToScreenReader = (message, priority = 'polite') => {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;
  
  document.body.appendChild(announcement);
  
  // Remove after announcement
  setTimeout(() => {
    announcement.remove();
  }, 1000);
};

/**
 * Create a skip link for keyboard navigation
 * @param {string} targetId - ID of target element to skip to
 * @param {string} label - Label for skip link
 * @returns {HTMLElement} Skip link element
 */
export const createSkipLink = (targetId, label = 'Skip to main content') => {
  const skipLink = document.createElement('a');
  skipLink.href = `#${targetId}`;
  skipLink.textContent = label;
  skipLink.className = 'skip-link';
  skipLink.setAttribute('aria-label', label);
  
  return skipLink;
};

/**
 * Accessibility Audit Utilities
 * Provides helpers for auditing accessibility compliance
 */

/**
 * Audit heading hierarchy
 * @param {HTMLElement} container - Container to audit
 * @returns {object} Audit result
 */
export const auditHeadingHierarchy = (container) => {
  const headings = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  const issues = [];
  let previousLevel = 0;
  
  if (headings.length === 0) {
    issues.push('No headings found');
  }
  
  headings.forEach((heading, index) => {
    const level = parseInt(heading.tagName[1]);
    
    if (index === 0 && level !== 1) {
      issues.push('First heading should be H1');
    }
    
    if (level - previousLevel > 1) {
      issues.push(`Heading hierarchy skipped from H${previousLevel} to H${level}`);
    }
    
    previousLevel = level;
  });
  
  return {
    valid: issues.length === 0,
    headingCount: headings.length,
    issues,
    headings: headings.map(h => ({
      level: h.tagName,
      text: h.textContent
    }))
  };
};

/**
 * Audit image alt text
 * @param {HTMLElement} container - Container to audit
 * @returns {object} Audit result
 */
export const auditImageAltText = (container) => {
  const images = Array.from(container.querySelectorAll('img'));
  const issues = [];
  const missingAlt = [];
  
  images.forEach(img => {
    if (!img.hasAttribute('alt')) {
      issues.push(`Image missing alt text: ${img.src}`);
      missingAlt.push(img);
    } else if (img.getAttribute('alt').trim() === '') {
      // Empty alt is OK for decorative images
      if (!img.hasAttribute('role') || img.getAttribute('role') !== 'presentation') {
        issues.push(`Image has empty alt text: ${img.src}`);
      }
    }
  });
  
  return {
    valid: issues.length === 0,
    imageCount: images.length,
    missingAltCount: missingAlt.length,
    issues,
    missingAlt
  };
};

/**
 * Audit form labels
 * @param {HTMLElement} container - Container to audit
 * @returns {object} Audit result
 */
export const auditFormLabels = (container) => {
  const inputs = Array.from(container.querySelectorAll('input, textarea, select'));
  const issues = [];
  const missingLabels = [];
  
  inputs.forEach(input => {
    const id = input.id;
    const ariaLabel = input.getAttribute('aria-label');
    const ariaLabelledBy = input.getAttribute('aria-labelledby');
    
    if (!id && !ariaLabel && !ariaLabelledBy) {
      issues.push(`Input missing label: ${input.name || input.type}`);
      missingLabels.push(input);
    } else if (id) {
      const label = container.querySelector(`label[for="${id}"]`);
      if (!label && !ariaLabel && !ariaLabelledBy) {
        issues.push(`Input missing associated label: ${id}`);
        missingLabels.push(input);
      }
    }
  });
  
  return {
    valid: issues.length === 0,
    inputCount: inputs.length,
    missingLabelCount: missingLabels.length,
    issues,
    missingLabels
  };
};

/**
 * Audit color contrast
 * @param {HTMLElement} container - Container to audit
 * @returns {object} Audit result
 */
export const auditColorContrast = (container) => {
  const textElements = Array.from(container.querySelectorAll('p, span, a, button, label, h1, h2, h3, h4, h5, h6'));
  const issues = [];
  const lowContrast = [];
  
  textElements.forEach(element => {
    const style = window.getComputedStyle(element);
    const color = style.color;
    const backgroundColor = style.backgroundColor;
    
    // Convert RGB to hex for contrast calculation
    const colorHex = rgbToHex(color);
    const bgHex = rgbToHex(backgroundColor);
    
    if (colorHex && bgHex) {
      const ratio = calculateContrastRatio(colorHex, bgHex);
      const isLargeText = parseInt(style.fontSize) >= 18 || 
                         (parseInt(style.fontSize) >= 14 && style.fontWeight >= 700);
      
      if (!meetsContrastStandard(ratio, 'AA', isLargeText)) {
        issues.push(`Low contrast (${ratio.toFixed(2)}:1) for: ${element.textContent.substring(0, 50)}`);
        lowContrast.push(element);
      }
    }
  });
  
  return {
    valid: issues.length === 0,
    elementCount: textElements.length,
    lowContrastCount: lowContrast.length,
    issues,
    lowContrast
  };
};

/**
 * Convert RGB color to hex
 * @param {string} rgb - RGB color string (e.g., 'rgb(255, 255, 255)')
 * @returns {string} Hex color code
 */
export const rgbToHex = (rgb) => {
  const match = rgb.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
  if (!match) return null;
  
  const r = parseInt(match[1]).toString(16).padStart(2, '0');
  const g = parseInt(match[2]).toString(16).padStart(2, '0');
  const b = parseInt(match[3]).toString(16).padStart(2, '0');
  
  return `#${r}${g}${b}`.toUpperCase();
};

/**
 * Comprehensive accessibility audit
 * @param {HTMLElement} container - Container to audit
 * @returns {object} Complete audit result
 */
export const performAccessibilityAudit = (container) => {
  const headingAudit = auditHeadingHierarchy(container);
  const imageAudit = auditImageAltText(container);
  const labelAudit = auditFormLabels(container);
  const contrastAudit = auditColorContrast(container);
  
  const totalIssues = 
    headingAudit.issues.length +
    imageAudit.issues.length +
    labelAudit.issues.length +
    contrastAudit.issues.length;
  
  return {
    valid: totalIssues === 0,
    totalIssues,
    headings: headingAudit,
    images: imageAudit,
    labels: labelAudit,
    contrast: contrastAudit,
    summary: {
      headingIssues: headingAudit.issues.length,
      imageIssues: imageAudit.issues.length,
      labelIssues: labelAudit.issues.length,
      contrastIssues: contrastAudit.issues.length
    }
  };
};

export default {
  // Color contrast
  hexToRgb,
  calculateLuminance,
  calculateContrastRatio,
  meetsContrastStandard,
  validateColorContrast,
  
  // ARIA labels
  generateAriaLabel,
  generateFormAriaAttrs,
  generateAlertAriaAttrs,
  generateModalAriaAttrs,
  
  // Keyboard navigation
  handleMenuKeyboard,
  moveFocus,
  getFocusableElements,
  trapFocus,
  
  // Alt text
  generateAltText,
  validateAltText,
  
  // Screen reader
  announceToScreenReader,
  createSkipLink,
  
  // Audit
  auditHeadingHierarchy,
  auditImageAltText,
  auditFormLabels,
  auditColorContrast,
  performAccessibilityAudit,
  rgbToHex
};
