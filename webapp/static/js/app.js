// SailPoint IIQ to ISC Migration Platform JavaScript

// Global variables
let discoveryStatus = 'idle';
let conversionStatus = 'idle';
let currentStep = 0;

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('SailPoint IIQ to ISC Migration Platform initialized');
    initializeApp();
});

function initializeApp() {
    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        var tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        var tooltipList = tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
    
    // Initialize progress circles
    initializeProgressCircles();
    
    // Set up event listeners
    setupEventListeners();
    
    // Check for saved state
    loadSavedState();
}

function setupEventListeners() {
    // Discovery process
    document.addEventListener('click', function(e) {
        if (e.target.matches('[data-action="start-discovery"]')) {
            e.preventDefault();
            startDiscoveryProcess();
        }
        
        if (e.target.matches('[data-action="start-conversion"]')) {
            e.preventDefault();
            startConversionProcess();
        }
        
        if (e.target.matches('[data-action="view-results"]')) {
            e.preventDefault();
            viewResults(e.target.dataset.type);
        }
    });
}

// Discovery Process Functions
async function startDiscoveryProcess() {
    if (discoveryStatus === 'running') {
        showNotification('Discovery process is already running', 'warning');
        return;
    }
    
    try {
        discoveryStatus = 'running';
        updateDiscoveryUI();
        
        showNotification('Starting IIQ environment discovery...', 'info');
        
        const response = await fetch('/api/discovery/start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            pollDiscoveryStatus();
            showNotification('Discovery process initiated successfully', 'success');
        } else {
            throw new Error(data.message || 'Failed to start discovery');
        }
        
    } catch (error) {
        console.error('Discovery error:', error);
        discoveryStatus = 'error';
        updateDiscoveryUI();
        showNotification('Failed to start discovery: ' + error.message, 'error');
    }
}

async function pollDiscoveryStatus() {
    const pollInterval = setInterval(async () => {
        try {
            const response = await fetch('/api/discovery/status');
            const data = await response.json();
            
            if (data.status === 'completed') {
                discoveryStatus = 'completed';
                updateDiscoveryUI();
                clearInterval(pollInterval);
                showNotification('Discovery completed successfully!', 'success');
                
                // Auto-refresh results if on discovery page
                if (window.location.pathname.includes('discovery')) {
                    setTimeout(() => location.reload(), 2000);
                }
            } else if (data.status === 'error') {
                discoveryStatus = 'error';
                updateDiscoveryUI();
                clearInterval(pollInterval);
                showNotification('Discovery failed: ' + (data.error || 'Unknown error'), 'error');
            }
            
            // Update progress if available
            if (data.progress) {
                updateProgressBar('discovery-progress', data.progress);
            }
            
        } catch (error) {
            console.error('Status polling error:', error);
            clearInterval(pollInterval);
        }
    }, 3000);
    
    // Stop polling after 10 minutes
    setTimeout(() => clearInterval(pollInterval), 600000);
}

// Conversion Process Functions
async function startConversionProcess() {
    if (conversionStatus === 'running') {
        showNotification('Conversion process is already running', 'warning');
        return;
    }
    
    if (discoveryStatus !== 'completed') {
        showNotification('Please complete discovery process first', 'warning');
        return;
    }
    
    try {
        conversionStatus = 'running';
        updateConversionUI();
        
        showNotification('Starting IIQ to ISC conversion...', 'info');
        
        const response = await fetch('/api/conversion/start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            pollConversionStatus();
            showNotification('Conversion process initiated successfully', 'success');
        } else {
            throw new Error(data.message || 'Failed to start conversion');
        }
        
    } catch (error) {
        console.error('Conversion error:', error);
        conversionStatus = 'error';
        updateConversionUI();
        showNotification('Failed to start conversion: ' + error.message, 'error');
    }
}

async function pollConversionStatus() {
    const pollInterval = setInterval(async () => {
        try {
            const response = await fetch('/api/conversion/status');
            const data = await response.json();
            
            if (data.status === 'completed') {
                conversionStatus = 'completed';
                updateConversionUI();
                clearInterval(pollInterval);
                showNotification('Conversion completed successfully!', 'success');
            } else if (data.status === 'error') {
                conversionStatus = 'error';
                updateConversionUI();
                clearInterval(pollInterval);
                showNotification('Conversion failed: ' + (data.error || 'Unknown error'), 'error');
            }
            
            // Update progress if available
            if (data.progress) {
                updateProgressBar('conversion-progress', data.progress);
            }
            
        } catch (error) {
            console.error('Status polling error:', error);
            clearInterval(pollInterval);
        }
    }, 3000);
    
    // Stop polling after 20 minutes
    setTimeout(() => clearInterval(pollInterval), 1200000);
}

// UI Update Functions
function updateDiscoveryUI() {
    const statusElements = document.querySelectorAll('[data-discovery-status]');
    const buttonElements = document.querySelectorAll('[data-action="start-discovery"]');
    
    statusElements.forEach(el => {
        const statusText = el.querySelector('.status-text');
        const statusIcon = el.querySelector('.status-icon');
        
        if (statusText && statusIcon) {
            switch (discoveryStatus) {
                case 'running':
                    statusText.textContent = 'Running...';
                    statusIcon.className = 'fas fa-spinner fa-spin status-icon text-primary';
                    break;
                case 'completed':
                    statusText.textContent = 'Completed';
                    statusIcon.className = 'fas fa-check-circle status-icon text-success';
                    break;
                case 'error':
                    statusText.textContent = 'Error';
                    statusIcon.className = 'fas fa-exclamation-circle status-icon text-danger';
                    break;
                default:
                    statusText.textContent = 'Ready';
                    statusIcon.className = 'fas fa-play status-icon text-muted';
            }
        }
    });
    
    buttonElements.forEach(btn => {
        if (discoveryStatus === 'running') {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Running...';
        } else {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-search me-2"></i>Start Discovery';
        }
    });
}

function updateConversionUI() {
    const statusElements = document.querySelectorAll('[data-conversion-status]');
    const buttonElements = document.querySelectorAll('[data-action="start-conversion"]');
    
    statusElements.forEach(el => {
        const statusText = el.querySelector('.status-text');
        const statusIcon = el.querySelector('.status-icon');
        
        if (statusText && statusIcon) {
            switch (conversionStatus) {
                case 'running':
                    statusText.textContent = 'Running...';
                    statusIcon.className = 'fas fa-spinner fa-spin status-icon text-primary';
                    break;
                case 'completed':
                    statusText.textContent = 'Completed';
                    statusIcon.className = 'fas fa-check-circle status-icon text-success';
                    break;
                case 'error':
                    statusText.textContent = 'Error';
                    statusIcon.className = 'fas fa-exclamation-circle status-icon text-danger';
                    break;
                default:
                    statusText.textContent = 'Ready';
                    statusIcon.className = 'fas fa-play status-icon text-muted';
            }
        }
    });
    
    buttonElements.forEach(btn => {
        if (conversionStatus === 'running') {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Running...';
        } else if (discoveryStatus !== 'completed') {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-lock me-2"></i>Discovery Required';
        } else {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-exchange-alt me-2"></i>Start Conversion';
        }
    });
}

function updateProgressBar(id, percentage) {
    const progressBar = document.getElementById(id);
    if (progressBar) {
        progressBar.style.width = percentage + '%';
        progressBar.setAttribute('aria-valuenow', percentage);
        progressBar.textContent = Math.round(percentage) + '%';
    }
}

// Progress Circle Animation
function initializeProgressCircles() {
    const circles = document.querySelectorAll('.readiness-circle[data-percentage]');
    
    circles.forEach(circle => {
        const percentage = parseInt(circle.getAttribute('data-percentage'));
        animateProgressCircle(circle, percentage);
    });
}

function animateProgressCircle(circle, percentage) {
    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;
    
    // Create SVG if it doesn't exist
    if (!circle.querySelector('svg')) {
        circle.innerHTML = `
            <svg width="80" height="80" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="${radius}" fill="none" stroke="#e9ecef" stroke-width="6"/>
                <circle cx="40" cy="40" r="${radius}" fill="none" stroke="#0066CC" stroke-width="6" 
                        stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}"
                        transform="rotate(-90 40 40)" class="progress-circle"/>
            </svg>
            <span class="percentage-text">${percentage}%</span>
        `;
    }
    
    // Animate the circle
    const progressCircle = circle.querySelector('.progress-circle');
    if (progressCircle) {
        setTimeout(() => {
            progressCircle.style.strokeDashoffset = offset;
            progressCircle.style.transition = 'stroke-dashoffset 1.5s ease-in-out';
        }, 500);
    }
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification-toast');
    existingNotifications.forEach(notification => notification.remove());
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification-toast alert alert-${getBootstrapType(type)} alert-dismissible fade show`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    `;
    
    notification.innerHTML = `
        <i class="fas ${getNotificationIcon(type)} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

function getBootstrapType(type) {
    const typeMap = {
        'success': 'success',
        'error': 'danger',
        'warning': 'warning',
        'info': 'info'
    };
    return typeMap[type] || 'info';
}

function getNotificationIcon(type) {
    const iconMap = {
        'success': 'fa-check-circle',
        'error': 'fa-exclamation-circle',
        'warning': 'fa-exclamation-triangle',
        'info': 'fa-info-circle'
    };
    return iconMap[type] || 'fa-info-circle';
}

// Data Export Functions
function exportData(type, format) {
    showNotification(`Exporting ${type} data in ${format} format...`, 'info');
    
    // Simulate export process
    setTimeout(() => {
        const filename = `sailpoint-${type}-${new Date().toISOString().split('T')[0]}.${format}`;
        showNotification(`Export completed: ${filename}`, 'success');
    }, 2000);
}

// Search and Filter Functions
function filterResults(searchTerm, category = 'all') {
    const results = document.querySelectorAll('.result-item');
    const searchLower = searchTerm.toLowerCase();
    
    results.forEach(result => {
        const text = result.textContent.toLowerCase();
        const resultCategory = result.dataset.category || 'all';
        
        const matchesSearch = !searchTerm || text.includes(searchLower);
        const matchesCategory = category === 'all' || resultCategory === category;
        
        if (matchesSearch && matchesCategory) {
            result.style.display = '';
        } else {
            result.style.display = 'none';
        }
    });
    
    updateResultCount();
}

function updateResultCount() {
    const visibleResults = document.querySelectorAll('.result-item:not([style*="display: none"])');
    const countElement = document.querySelector('.result-count');
    
    if (countElement) {
        countElement.textContent = `${visibleResults.length} results`;
    }
}

// State Management
function saveState() {
    const state = {
        discoveryStatus: discoveryStatus,
        conversionStatus: conversionStatus,
        timestamp: Date.now()
    };
    
    try {
        localStorage.setItem('sailpoint-migration-state', JSON.stringify(state));
    } catch (error) {
        console.warn('Failed to save state:', error);
    }
}

function loadSavedState() {
    try {
        const savedState = localStorage.getItem('sailpoint-migration-state');
        if (savedState) {
            const state = JSON.parse(savedState);
            
            // Only restore state if it's less than 24 hours old
            if (Date.now() - state.timestamp < 86400000) {
                discoveryStatus = state.discoveryStatus || 'idle';
                conversionStatus = state.conversionStatus || 'idle';
                
                updateDiscoveryUI();
                updateConversionUI();
            }
        }
    } catch (error) {
        console.warn('Failed to load saved state:', error);
    }
}

// Utility Functions
function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export functions for use in other files
window.SailPointMigration = {
    startDiscoveryProcess,
    startConversionProcess,
    showNotification,
    exportData,
    filterResults,
    saveState,
    loadSavedState
};

// Auto-save state periodically
setInterval(saveState, 30000); // Save every 30 seconds
