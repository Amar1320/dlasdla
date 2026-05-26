// 3arbHost - Main JavaScript

// Image fallback handler (CSP-compliant)
document.addEventListener('DOMContentLoaded', function() {
  const images = document.querySelectorAll('img[data-fallback]');
  images.forEach(img => {
    img.addEventListener('error', function() {
      const fallback = this.getAttribute('data-fallback');
      if (fallback && this.src !== fallback) {
        this.src = fallback;
      }
    }, { once: true });
  });
});

// Toast notifications
const toastContainer = document.createElement('div');
toastContainer.className = 'toast-container';
document.body.appendChild(toastContainer);

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Mobile menu toggle
function toggleMobileMenu() {
  const sidebar = document.querySelector('.dashboard-sidebar, .admin-sidebar');
  const overlay = document.querySelector('.mobile-overlay');
  const main = document.querySelector('.admin-main, .dashboard-main');
  
  if (sidebar) {
    // For admin sidebar
    if (sidebar.classList.contains('admin-sidebar')) {
      sidebar.classList.toggle('mobile-visible');
      if (overlay) overlay.classList.toggle('visible');
      if (main) main.classList.toggle('sidebar-hidden');
    } 
    // For dashboard sidebar  
    else {
      sidebar.classList.toggle('open');
    }
  }
}

// Close mobile menu
function closeMobileMenu() {
  const sidebar = document.querySelector('.dashboard-sidebar, .admin-sidebar');
  const overlay = document.querySelector('.mobile-overlay');
  const main = document.querySelector('.admin-main, .dashboard-main');
  
  if (sidebar) {
    // For admin sidebar
    if (sidebar.classList.contains('admin-sidebar')) {
      sidebar.classList.remove('mobile-visible');
      if (overlay) overlay.classList.remove('visible');
      if (main) main.classList.remove('sidebar-hidden');
    } 
    // For dashboard sidebar  
    else {
      sidebar.classList.remove('open');
    }
  }
}

// Copy to clipboard
function copyToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Copied to clipboard!');
    }).catch(() => {
      fallbackCopy(text);
    });
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  showToast('Copied!');
}

// Format numbers
function formatNumber(num) {
  return new Intl.NumberFormat().format(num);
}

// Format date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString();
}

// Format relative time
function formatRelativeTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
}

// Confirm action
async function confirmAction(message, callback, options = {}) {
  const confirmed = await showConfirm(message, options);
  if (confirmed) {
    callback();
  }
}

// API helper
async function api(url, options = {}) {
  const defaults = {
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const response = await fetch(url, { ...defaults, ...options });
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  
  return data;
}

// CSRF-protected fetch helper
async function fetchWithCSRF(url, options = {}) {
  // Try to get CSRF token from multiple sources
  let csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
  
  // If not found in meta, try to get from form input
  if (!csrfToken) {
    const csrfInput = document.querySelector('input[name="_csrf"]');
    if (csrfInput) {
      csrfToken = csrfInput.value;
    }
  }
  
  // CSRF debug logs removed for security
    
  // Handle FormData differently
  const isFormData = options.body instanceof FormData;
  
  const defaults = {
    headers: {
      'X-CSRF-Token': csrfToken,
      'X-Requested-With': 'XMLHttpRequest'
    }
  };
  
  // For FormData, add CSRF token to the body and don't set Content-Type
  if (isFormData && csrfToken) {
    options.body.append('_csrf', csrfToken);
  }
  
  // Only set Content-Type for non-FormData requests if not already set
  if (!isFormData && !options.headers?.['Content-Type']) {
    defaults.headers['Content-Type'] = 'application/json';
  }
  
  // Debug logs removed for security
  
  // Merge headers properly to avoid overriding defaults
  const mergedOptions = {
    ...defaults,
    ...options,
    headers: {
      ...defaults.headers,
      ...(options.headers || {})
    }
  };
  
  const response = await fetch(url, mergedOptions);
  
  // Always return the response object, let the caller handle parsing
  return response;
}

// Helper function to parse response safely
async function parseResponse(response) {
  if (!response.ok) {
    // Try to get error message from JSON response, fallback to text or status
    let errorMessage = 'Something went wrong';
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorData.message || errorMessage;
    } catch (e) {
      // If JSON parsing fails, try to get text response
      try {
        errorMessage = await response.text();
      } catch (textError) {
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
    }
    throw new Error(errorMessage);
  }
  
  // Try to parse JSON
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch (jsonError) {
      return { success: false, error: 'Invalid response from server' };
    }
  } else {
    // For non-JSON responses, try to get text and create a default response
    try {
      const text = await response.text();
      return { success: true, message: text };
    } catch (textError) {
      return { success: false, error: 'Invalid response from server' };
    }
  }
}

// Get CSRF token helper
function getCSRFToken() {
  // Try to get CSRF token from multiple sources
  let csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
  
  // If not found in meta, try to get from form input
  if (!csrfToken) {
    const csrfInput = document.querySelector('input[name="_csrf"]');
    if (csrfInput) {
      csrfToken = csrfInput.value;
    }
  }
  
  return csrfToken;
}

// Language switcher
function switchLanguage(lang) {
  document.cookie = `lang=${lang};path=/;max-age=31536000`;
  location.reload();
}

// Close modal on escape key
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
      if (modal.style.display !== 'none') {
        modal.style.display = 'none';
      }
    });
  }
});

// Close modal on backdrop click
document.addEventListener('click', function(e) {
  if (e.target.classList.contains('modal')) {
    e.target.style.display = 'none';
  }
});

// Auto-hide flash messages
document.addEventListener('DOMContentLoaded', function() {
  const flashMessages = document.querySelectorAll('.flash-message');
  flashMessages.forEach(msg => {
    setTimeout(() => {
      msg.style.opacity = '0';
      setTimeout(() => msg.remove(), 300);
    }, 5000);
  });
});

// Form validation
document.addEventListener('DOMContentLoaded', function() {
  const forms = document.querySelectorAll('form[data-validate]');
  forms.forEach(form => {
    form.addEventListener('submit', function(e) {
      let valid = true;
      const inputs = form.querySelectorAll('[required]');
      
      inputs.forEach(input => {
        if (!input.value.trim()) {
          valid = false;
          input.style.borderColor = 'var(--danger-500)';
        } else {
          input.style.borderColor = '';
        }
      });
      
      if (!valid) {
        e.preventDefault();
        showToast('Please fill in all required fields', 'error');
      }
    });
  });
});

// Console output colorization
function colorizeConsoleOutput(text) {
  // ANSI color codes to HTML
  const colors = {
    '30': '#000',
    '31': '#e74c3c',
    '32': '#2ecc71',
    '33': '#f1c40f',
    '34': '#3498db',
    '35': '#9b59b6',
    '36': '#1abc9c',
    '37': '#ecf0f1'
  };
  
  return text
    .replace(/\x1b\[(\d+)m/g, (match, code) => {
      if (colors[code]) {
        return `<span style="color: ${colors[code]}">`;
      }
      if (code === '0') {
        return '</span>';
      }
      return '';
    })
    .replace(/\n/g, '<br>');
}

// Polling helper
function poll(fn, interval = 5000) {
  fn();
  return setInterval(fn, interval);
}

// Debounce helper
function debounce(fn, delay = 300) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Screen size helper with breakpoint mapping
function getScreenSize() {
  const width = window.innerWidth;
  const breakpoints = {
    xs: 0,
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
    '2xl': 1536
  };
  
  let currentBreakpoint = 'xs';
  for (const [name, value] of Object.entries(breakpoints)) {
    if (width >= value) {
      currentBreakpoint = name;
    }
  }
  
  return {
    width,
    height: window.innerHeight,
    breakpoint: currentBreakpoint,
    isMobile: width < 768,
    isTablet: width >= 768 && width < 1024,
    isDesktop: width >= 1024
  };
}

// Responsive resize handler
const handleResize = debounce(function() {
  const screenSize = getScreenSize();
  
  // Close mobile menus/sidebars on upsize
  if (!screenSize.isMobile) {
    // Close mobile menu if it exists
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navLinks = document.getElementById('navLinks');
    if (mobileMenuToggle && navLinks) {
      mobileMenuToggle.classList.remove('active');
      navLinks.classList.remove('active');
    }
    
    // Close all sidebars if they exist
    closeMobileMenu();
  }
  
  // Trigger custom resize event for other components
  window.dispatchEvent(new CustomEvent('responsiveResize', { detail: screenSize }));
}, 300);

// Initialize resize listener
window.addEventListener('resize', handleResize);

// Dashboard sidebar toggle
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  
  if (sidebar && overlay) {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  }
}

// Export for use in other scripts
window.app = {
  showToast,
  copyToClipboard,
  formatNumber,
  formatDate,
  formatRelativeTime,
  confirmAction,
  api,
  fetchWithCSRF,
  parseResponse,
  getCSRFToken,
  switchLanguage,
  poll,
  debounce,
  colorizeConsoleOutput,
  getScreenSize,
  toggleMobileMenu,
  closeMobileMenu,
  toggleSidebar
};

// Also make showToast globally available for backward compatibility
// Don't overwrite if admin layout's ToastManager already set a better version
if (!window.showToast || !window.toastManager) {
  window.showToast = showToast;
}

// ==================== WEBSOCKET RATE LIMIT HANDLING ====================

// Rate limit countdown timer
let rateLimitTimer = null;
let rateLimitStartTime = null;
let rateLimitDuration = 0;

/**
 * Handle rate limit notifications from WebSocket
 * @param {object} data - Rate limit data
 */
function handleRateLimit(data) {
  // Clear any existing timer
  if (rateLimitTimer) {
    clearInterval(rateLimitTimer);
    rateLimitTimer = null;
  }
  
  // Store rate limit info
  rateLimitStartTime = Date.now();
  rateLimitDuration = data.waitTime || (data.retryAfter * 1000);
  
  // Show initial rate limit notification
  const waitSeconds = Math.ceil(rateLimitDuration / 1000);
  showToast(`Rate limit exceeded. Retrying in ${waitSeconds} seconds...`, 'warning');
  
  // Start countdown
  rateLimitTimer = setInterval(() => {
    const elapsed = Date.now() - rateLimitStartTime;
    const remaining = Math.max(0, rateLimitDuration - elapsed);
    const remainingSeconds = Math.ceil(remaining / 1000);
    
    if (remaining <= 0) {
      // Rate limit expired
      clearInterval(rateLimitTimer);
      rateLimitTimer = null;
      showToast('Rate limit expired. Reconnecting...', 'success');
      
      // Trigger reconnection if there's an active WebSocket
      if (window.consoleWebSocket && !window.consoleWebSocket.connected) {
        window.consoleWebSocket.connect();
      }
    } else {
      // Update countdown display
      updateRateLimitDisplay(remainingSeconds);
    }
  }, 1000);
}

/**
 * Update rate limit countdown display
 * @param {number} remainingSeconds - Remaining seconds
 */
function updateRateLimitDisplay(remainingSeconds) {
  // Update any rate limit UI elements
  const rateLimitElements = document.querySelectorAll('.rate-limit-countdown');
  rateLimitElements.forEach(element => {
    element.textContent = `Retrying in ${remainingSeconds} seconds...`;
  });
  
  // Update progress bars if they exist
  const progressBars = document.querySelectorAll('.rate-limit-progress');
  progressBars.forEach(bar => {
    const totalSeconds = Math.ceil(rateLimitDuration / 1000);
    const progress = ((totalSeconds - remainingSeconds) / totalSeconds) * 100;
    bar.style.width = `${progress}%`;
  });
}

/**
 * Handle rate limit wait progress updates
 * @param {object} data - Wait progress data
 */
function handleRateLimitWait(data) {
  const remaining = Math.ceil(data.remaining);
  const total = Math.ceil(data.total);
  
  // Update progress display
  updateRateLimitDisplay(remaining);
  
  // Update detailed progress if element exists
  const detailedElement = document.querySelector('.rate-limit-detailed');
  if (detailedElement) {
    detailedElement.textContent = `Waiting: ${remaining}s / ${total}s`;
  }
}

/**
 * Clear rate limit state
 */
function clearRateLimitState() {
  if (rateLimitTimer) {
    clearInterval(rateLimitTimer);
    rateLimitTimer = null;
  }
  
  rateLimitStartTime = null;
  rateLimitDuration = 0;
  
  // Clear UI elements
  const rateLimitElements = document.querySelectorAll('.rate-limit-countdown');
  rateLimitElements.forEach(element => {
    element.textContent = '';
  });
  
  const progressBars = document.querySelectorAll('.rate-limit-progress');
  progressBars.forEach(bar => {
    bar.style.width = '0%';
  });
}

/**
 * Setup WebSocket rate limit handling
 * @param {WebSocket} ws - WebSocket instance
 */
function setupWebSocketRateLimitHandling(ws) {
  // Store reference for reconnection
  window.consoleWebSocket = ws;
  
  // Listen for rate limit messages
  ws.addEventListener('message', (event) => {
    try {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'rate_limited':
          handleRateLimit(data);
          break;
          
        case 'rate_limit_wait':
          handleRateLimitWait(data);
          break;
          
        case 'connection_status':
          if (data.status === 'connected') {
            clearRateLimitState();
            showToast('Connected to server console', 'success');
          }
          break;
          
        case 'error':
          if (data.message.includes('Rate limit')) {
            handleRateLimit({ waitTime: 60000, retryAfter: 60 }); // Default 1 minute
          }
          break;
      }
    } catch (error) {
      console.error('[RateLimit] Error parsing WebSocket message:', error);
    }
  });
  
  // Handle connection close
  ws.addEventListener('close', () => {
    clearRateLimitState();
  });
}

// Export rate limit functions
window.rateLimitHandler = {
  handleRateLimit,
  clearRateLimitState,
  setupWebSocketRateLimitHandling
};
