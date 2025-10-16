/**
 * Renderer process script for the Keyboard Tracker UI
 */

// DOM elements
const tabButtons = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');
const usageDateInput = document.getElementById('usage-date');
const loadDailyUsageBtn = document.getElementById('load-daily-usage');
const dailyUsageDisplay = document.getElementById('daily-usage-display');
const combinationsList = document.getElementById('combinations-list');
const currentLayerNumber = document.getElementById('current-layer-number');
const currentConfigDisplay = document.getElementById('current-config-display');
const configNameInput = document.getElementById('config-name');
const configDataTextarea = document.getElementById('config-data');
const saveConfigBtn = document.getElementById('save-config');
const exportJsonBtn = document.getElementById('export-json');
const exportCsvBtn = document.getElementById('export-csv');
const exportStatus = document.getElementById('export-status');

// Test Keys elements
const keyTestZone = document.getElementById('key-test-zone');
const currentKeysDisplay = document.getElementById('current-keys');
const currentLayerTest = document.getElementById('current-layer-test');
const currentCombinationDisplay = document.getElementById('current-combination');
const keyLog = document.getElementById('key-log');
const clearLogBtn = document.getElementById('clear-log');
const toggleRecordingBtn = document.getElementById('toggle-recording');

// Keyboard Layout elements
const detectedLayoutSpan = document.getElementById('detected-layout');
const detectedLanguageSpan = document.getElementById('detected-language');
const inputSourceSpan = document.getElementById('input-source');
const keyboardTypeSpan = document.getElementById('keyboard-type');
const refreshLayoutBtn = document.getElementById('refresh-layout');
const testLayoutBtn = document.getElementById('test-layout');
const keyboardPreview = document.getElementById('keyboard-preview');

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    loadOverviewStats();
    loadKeyCombinations();
    loadKeymapConfig();
    setDefaultDate();

    // Set up event listeners
    setupEventListeners();

    // Check permissions
    checkKeyboardPermissions();

    // Initialize test functionality
    initializeKeyTesting();

    // Initialize keyboard layout detection
    initializeKeyboardLayout();

    // Refresh data every 30 seconds
    setInterval(() => {
        loadOverviewStats();
        loadKeyCombinations();
    }, 30000);
});

/**
 * Initialize tab navigation
 */
function initializeTabs() {
    tabButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const targetTab = e.target.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });
}

/**
 * Switch to a specific tab
 * @param {string} tabName - Name of the tab to switch to
 */
function switchTab(tabName) {
    // Update tab buttons
    tabButtons.forEach(button => {
        button.classList.remove('active');
        if (button.getAttribute('data-tab') === tabName) {
            button.classList.add('active');
        }
    });

    // Update tab content
    tabContents.forEach(content => {
        content.classList.remove('active');
        if (content.id === tabName) {
            content.classList.add('active');
        }
    });
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    loadDailyUsageBtn.addEventListener('click', loadDailyUsageForDate);
    saveConfigBtn.addEventListener('click', saveKeymapConfig);
    exportJsonBtn.addEventListener('click', exportAsJson);
    exportCsvBtn.addEventListener('click', exportAsCsv);
    clearLogBtn.addEventListener('click', clearKeyLog);
    toggleRecordingBtn.addEventListener('click', toggleRecording);
    refreshLayoutBtn?.addEventListener('click', detectKeyboardLayout);
    testLayoutBtn?.addEventListener('click', testKeyboardLayout);
}

/**
 * Load overview statistics
 */
async function loadOverviewStats() {
    try {
        const stats = await window.electronAPI.getKeyboardStats();

        document.getElementById('total-keys').textContent = stats.totalKeys.toLocaleString();
        document.getElementById('total-combinations').textContent = stats.totalCombinations.toLocaleString();
        document.getElementById('total-days').textContent = stats.totalDays;
        document.getElementById('avg-keys-day').textContent = stats.averageKeysPerDay.toLocaleString();
    } catch (error) {
        console.error('Error loading overview stats:', error);
        showError('Failed to load overview statistics');
    }
}

/**
 * Set default date to today
 */
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    usageDateInput.value = today;
}

/**
 * Load daily usage for the selected date
 */
async function loadDailyUsageForDate() {
    const selectedDate = usageDateInput.value;
    if (!selectedDate) {
        showError('Please select a date');
        return;
    }

    try {
        const dailyUsage = await window.electronAPI.getDailyUsage(selectedDate);

        if (dailyUsage) {
            displayDailyUsage(dailyUsage);
        } else {
            dailyUsageDisplay.innerHTML = '<p>No data available for the selected date</p>';
        }
    } catch (error) {
        console.error('Error loading daily usage:', error);
        showError('Failed to load daily usage data');
    }
}

/**
 * Display daily usage data
 * @param {Object} usage - Daily usage data object
 */
function displayDailyUsage(usage) {
    const html = `
        <div class="usage-stats">
            <div class="usage-stat">
                <strong>Total Keys:</strong> ${usage.total_keys.toLocaleString()}
            </div>
            <div class="usage-stat">
                <strong>Key Combinations:</strong> ${usage.total_combinations.toLocaleString()}
            </div>
            <div class="usage-stat">
                <strong>Most Used Key:</strong> ${usage.most_used_key || 'N/A'}
            </div>
            <div class="usage-stat">
                <strong>Most Used Combination:</strong> ${usage.most_used_combination || 'N/A'}
            </div>
            <div class="usage-stat">
                <strong>Active Layers:</strong> ${usage.active_layers || 'None'}
            </div>
        </div>
    `;

    dailyUsageDisplay.innerHTML = html;
}

/**
 * Load key combinations data
 */
async function loadKeyCombinations() {
    try {
        const combinations = await window.electronAPI.getKeyCombinations();
        displayKeyCombinations(combinations);
    } catch (error) {
        console.error('Error loading key combinations:', error);
        combinationsList.innerHTML = '<tr><td colspan="3">Error loading combinations</td></tr>';
    }
}

/**
 * Display key combinations in the table
 * @param {Array} combinations - Array of key combination objects
 */
function displayKeyCombinations(combinations) {
    if (!combinations || combinations.length === 0) {
        combinationsList.innerHTML = '<tr><td colspan="3">No key combinations recorded yet</td></tr>';
        return;
    }

    const html = combinations.map(combo => `
        <tr>
            <td><code>${combo.combination}</code></td>
            <td>${combo.count.toLocaleString()}</td>
            <td>${new Date(combo.last_used).toLocaleString()}</td>
        </tr>
    `).join('');

    combinationsList.innerHTML = html;
}

/**
 * Load keymap configuration
 */
async function loadKeymapConfig() {
    try {
        const config = await window.electronAPI.getKeymapConfig();

        if (config) {
            displayKeymapConfig(config);
        } else {
            currentConfigDisplay.innerHTML = '<p>No keymap configuration loaded</p>';
        }
    } catch (error) {
        console.error('Error loading keymap config:', error);
        currentConfigDisplay.innerHTML = '<p>Error loading keymap configuration</p>';
    }
}

/**
 * Display keymap configuration
 * @param {Object} config - Keymap configuration object
 */
function displayKeymapConfig(config) {
    const html = `
        <div class="config-info">
            <h4>${config.name}</h4>
            <p><strong>Created:</strong> ${new Date(config.created_at).toLocaleString()}</p>
            <details>
                <summary>Configuration Data</summary>
                <pre><code>${JSON.stringify(JSON.parse(config.config_data), null, 2)}</code></pre>
            </details>
        </div>
    `;

    currentConfigDisplay.innerHTML = html;
}

/**
 * Save keymap configuration
 */
async function saveKeymapConfig() {
    const name = configNameInput.value.trim();
    const data = configDataTextarea.value.trim();

    if (!name || !data) {
        showError('Please provide both configuration name and data');
        return;
    }

    try {
        // Enhanced input validation
        const validationResult = validateKeymapInput(name, data);
        if (!validationResult.isValid) {
            showError(validationResult.error);
            return;
        }

        // Validate and sanitize JSON
        const parsedData = JSON.parse(data);
        const sanitizedData = sanitizeKeymapData(parsedData);

        const config = {
            name: sanitizeConfigName(name),
            data: sanitizedData
        };

        const success = await window.electronAPI.updateKeymapConfig(config);

        if (success) {
            showSuccess('Keymap configuration saved successfully');
            configNameInput.value = '';
            configDataTextarea.value = '';
            loadKeymapConfig(); // Refresh the display
        } else {
            showError('Failed to save keymap configuration');
        }
    } catch (error) {
        console.error('Error saving keymap config:', error);
        showError('Invalid JSON format or save error');
    }
}

/**
 * Export data as JSON
 */
async function exportAsJson() {
    try {
        const data = await window.electronAPI.exportData();
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });

        downloadFile(blob, `keyboard-tracker-export-${new Date().toISOString().split('T')[0]}.json`);
        showSuccess('Data exported successfully as JSON');
    } catch (error) {
        console.error('Error exporting JSON:', error);
        showError('Failed to export data as JSON');
    }
}

/**
 * Export data as CSV
 */
async function exportAsCsv() {
    try {
        const data = await window.electronAPI.exportData();
        const csv = convertToCSV(data);
        const blob = new Blob([csv], { type: 'text/csv' });

        downloadFile(blob, `keyboard-tracker-export-${new Date().toISOString().split('T')[0]}.csv`);
        showSuccess('Data exported successfully as CSV');
    } catch (error) {
        console.error('Error exporting CSV:', error);
        showError('Failed to export data as CSV');
    }
}

/**
 * Convert data to CSV format
 * @param {Object} data - Export data object
 * @returns {string} CSV formatted string
 */
function convertToCSV(data) {
    let csv = '';

    // Key combinations
    csv += 'Key Combinations\n';
    csv += 'Combination,Count,Timestamp,Layer,Date\n';
    data.keyCombinations.forEach(row => {
        csv += `"${row.combination}",${row.count},"${row.timestamp}",${row.layer},"${row.date}"\n`;
    });

    csv += '\nSingle Keys\n';
    csv += 'Key,Timestamp,Layer,Date\n';
    data.singleKeys.forEach(row => {
        csv += `"${row.key_name}","${row.timestamp}",${row.layer},"${row.date}"\n`;
    });

    csv += '\nDaily Usage\n';
    csv += 'Date,Total Keys,Total Combinations,Most Used Key,Most Used Combination,Active Layers\n';
    data.dailyUsage.forEach(row => {
        csv += `"${row.date}",${row.total_keys},${row.total_combinations},"${row.most_used_key}","${row.most_used_combination}","${row.active_layers}"\n`;
    });

    return csv;
}

/**
 * Download a file
 * @param {Blob} blob - File blob
 * @param {string} filename - Filename
 */
function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Show success message
 * @param {string} message - Success message
 */
function showSuccess(message) {
    exportStatus.textContent = message;
    exportStatus.className = 'export-status success';
    setTimeout(() => {
        exportStatus.textContent = '';
        exportStatus.className = 'export-status';
    }, 3000);
}

/**
 * Show error message (sanitized)
 * @param {string} message - Error message
 */
function showError(message) {
    const sanitizedMessage = sanitizeErrorMessage(message);
    exportStatus.textContent = sanitizedMessage;
    exportStatus.className = 'export-status error';
    setTimeout(() => {
        exportStatus.textContent = '';
        exportStatus.className = 'export-status';
    }, 5000);
}

/**
 * Sanitize error messages to prevent information leakage
 * @param {string} message - Original error message
 * @returns {string} Sanitized error message
 */
function sanitizeErrorMessage(message) {
    if (!message || typeof message !== 'string') {
        return 'An unknown error occurred';
    }

    // Remove potentially sensitive paths
    let sanitized = message
        .replace(/\/Users\/[^\/]+/g, '/Users/[user]')
        .replace(/C:\\Users\\[^\\]+/g, 'C:\\Users\\[user]')
        .replace(/\/home\/[^\/]+/g, '/home/[user]');

    // Remove stack traces and technical details
    sanitized = sanitized.split('\n')[0]; // Take only first line

    // Limit length to prevent long error messages
    if (sanitized.length > 200) {
        sanitized = sanitized.substring(0, 197) + '...';
    }

    // Remove HTML/XML tags if any
    sanitized = sanitized.replace(/<[^>]*>/g, '');

    // Common error message mappings for user-friendly messages
    const errorMappings = {
        'ENOENT': 'File or directory not found',
        'EACCES': 'Permission denied',
        'EPERM': 'Operation not permitted',
        'EMFILE': 'Too many open files',
        'ENOTDIR': 'Not a directory',
        'EISDIR': 'Is a directory',
        'NetworkError': 'Network connection error',
        'SecurityError': 'Security restriction',
        'SyntaxError': 'Invalid format'
    };

    // Replace technical errors with user-friendly messages
    for (const [techError, friendlyError] of Object.entries(errorMappings)) {
        if (sanitized.includes(techError)) {
            return friendlyError;
        }
    }

    return sanitized;
}

// ====== INPUT VALIDATION & SECURITY ======

/**
 * Validate keymap configuration input
 * @param {string} name - Configuration name
 * @param {string} data - JSON data string
 * @returns {Object} Validation result
 */
function validateKeymapInput(name, data) {
    // Name validation
    if (name.length > 100) {
        return { isValid: false, error: 'Configuration name must be 100 characters or less' };
    }

    if (!/^[a-zA-Z0-9\s\-_\.]+$/.test(name)) {
        return { isValid: false, error: 'Configuration name contains invalid characters. Use only letters, numbers, spaces, hyphens, underscores, and periods.' };
    }

    // Data size validation (max 1MB)
    if (data.length > 1024 * 1024) {
        return { isValid: false, error: 'Configuration data is too large (max 1MB allowed)' };
    }

    // JSON structure validation
    try {
        const parsed = JSON.parse(data);

        // Validate it's an object
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            return { isValid: false, error: 'Configuration must be a valid JSON object' };
        }

        // Check for suspicious properties
        const suspiciousKeys = ['__proto__', 'constructor', 'prototype', 'eval', 'function'];
        const keys = getAllKeys(parsed);
        for (const suspiciousKey of suspiciousKeys) {
            if (keys.some(key => key.toLowerCase().includes(suspiciousKey))) {
                return { isValid: false, error: 'Configuration contains potentially unsafe properties' };
            }
        }

        // Validate maximum nesting depth (prevent prototype pollution)
        if (getObjectDepth(parsed) > 10) {
            return { isValid: false, error: 'Configuration object is too deeply nested (max 10 levels)' };
        }

        return { isValid: true };
    } catch (error) {
        return { isValid: false, error: 'Invalid JSON format: ' + error.message };
    }
}

/**
 * Sanitize configuration name
 * @param {string} name - Configuration name
 * @returns {string} Sanitized name
 */
function sanitizeConfigName(name) {
    return name
        .trim()
        .replace(/[<>]/g, '') // Remove angle brackets
        .replace(/['"]/g, '') // Remove quotes
        .substring(0, 100); // Enforce length limit
}

/**
 * Sanitize keymap data object
 * @param {Object} data - Parsed JSON data
 * @returns {Object} Sanitized data
 */
function sanitizeKeymapData(data) {
    // Deep clone to avoid modifying original
    const sanitized = JSON.parse(JSON.stringify(data));

    // Remove dangerous properties
    const dangerousKeys = ['__proto__', 'constructor', 'prototype'];
    removeDangerousKeys(sanitized, dangerousKeys);

    return sanitized;
}

/**
 * Get all keys from an object recursively
 * @param {Object} obj - Object to scan
 * @returns {Array} Array of all keys
 */
function getAllKeys(obj) {
    const keys = [];

    function traverse(current) {
        if (typeof current === 'object' && current !== null) {
            Object.keys(current).forEach(key => {
                keys.push(key);
                traverse(current[key]);
            });
        }
    }

    traverse(obj);
    return keys;
}

/**
 * Get maximum nesting depth of an object
 * @param {Object} obj - Object to analyze
 * @returns {number} Maximum depth
 */
function getObjectDepth(obj) {
    if (typeof obj !== 'object' || obj === null) {
        return 0;
    }

    let maxDepth = 0;
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            const depth = 1 + getObjectDepth(obj[key]);
            maxDepth = Math.max(maxDepth, depth);
        }
    }

    return maxDepth;
}

/**
 * Remove dangerous keys from object recursively
 * @param {Object} obj - Object to clean
 * @param {Array} dangerousKeys - Keys to remove
 */
function removeDangerousKeys(obj, dangerousKeys) {
    if (typeof obj !== 'object' || obj === null) {
        return;
    }

    for (const key of dangerousKeys) {
        delete obj[key];
    }

    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            removeDangerousKeys(obj[key], dangerousKeys);
        }
    }
}

// ====== KEY TESTING FUNCTIONALITY ======

/**
 * State for key testing
 */
const testState = {
    pressedKeys: new Set(),
    recording: true,
    currentLayer: 0
};

/**
 * Initialize key testing functionality
 */
function initializeKeyTesting() {
    if (!keyTestZone) return;

    // Set up keyboard event listeners for the test zone
    keyTestZone.addEventListener('keydown', handleTestKeyDown);
    keyTestZone.addEventListener('keyup', handleTestKeyUp);
    keyTestZone.addEventListener('focus', () => {
        keyTestZone.classList.add('active');
        logKeyEvent('info', 'Test zone focused - ready to capture keys');
    });
    keyTestZone.addEventListener('blur', () => {
        keyTestZone.classList.remove('active');
        logKeyEvent('info', 'Test zone lost focus');
    });

    // Initialize displays
    updateCurrentDetection();

    // Log initial message
    logKeyEvent('info', 'Key testing initialized - click in test area and press keys');
}

/**
 * Handle key down events in test zone
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleTestKeyDown(event) {
    if (!testState.recording) return;

    event.preventDefault(); // Prevent default browser behavior

    const keyName = normalizeKeyName(event);
    testState.pressedKeys.add(keyName);

    // Detect layer changes
    detectTestLayer();

    // Log the key event
    logKeyEvent('keydown', keyName, {
        code: event.code,
        key: event.key,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        metaKey: event.metaKey
    });

    // Update displays
    updateCurrentDetection();

    // Test with backend if it's a combination
    if (testState.pressedKeys.size > 1) {
        testWithBackend(Array.from(testState.pressedKeys));
    }
}

/**
 * Handle key up events in test zone
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleTestKeyUp(event) {
    if (!testState.recording) return;

    event.preventDefault();

    const keyName = normalizeKeyName(event);
    testState.pressedKeys.delete(keyName);

    // Log the key event
    logKeyEvent('keyup', keyName);

    // Update displays
    updateCurrentDetection();
}

/**
 * Normalize key names for consistent display
 * @param {KeyboardEvent} event - Keyboard event
 * @returns {string} Normalized key name
 */
function normalizeKeyName(event) {
    const keyMap = {
        'ControlLeft': 'Ctrl',
        'ControlRight': 'Ctrl',
        'AltLeft': 'Alt',
        'AltRight': 'Alt',
        'ShiftLeft': 'Shift',
        'ShiftRight': 'Shift',
        'MetaLeft': 'Cmd',
        'MetaRight': 'Cmd',
        'Space': 'Space',
        'Enter': 'Enter',
        'Escape': 'Esc',
        'Backspace': 'Backspace',
        'Delete': 'Delete',
        'Tab': 'Tab'
    };

    // Use code for special keys, key for regular keys
    if (keyMap[event.code]) {
        return keyMap[event.code];
    }

    // For regular letters and numbers, use the key value
    if (event.key.length === 1) {
        return event.key.toUpperCase();
    }

    // For other keys, use the key name
    return event.key;
}

/**
 * Detect current layer based on pressed modifier keys
 */
function detectTestLayer() {
    const hasShift = testState.pressedKeys.has('Shift');
    const hasFunction = testState.pressedKeys.has('Fn') || testState.pressedKeys.has('Function');
    const hasCtrl = testState.pressedKeys.has('Ctrl');
    const hasAlt = testState.pressedKeys.has('Alt');
    const hasCmd = testState.pressedKeys.has('Cmd');

    let newLayer = 0;
    if (hasFunction && hasShift) {
        newLayer = 3;
    } else if (hasFunction) {
        newLayer = 2;
    } else if (hasShift) {
        newLayer = 1;
    } else if (hasCtrl || hasAlt || hasCmd) {
        newLayer = 4; // Modifier layer
    }

    if (newLayer !== testState.currentLayer) {
        const oldLayer = testState.currentLayer;
        testState.currentLayer = newLayer;
        logKeyEvent('layer', `Layer changed: ${oldLayer} → ${newLayer}`);
    }
}

/**
 * Update the current detection display
 */
function updateCurrentDetection() {
    if (!currentKeysDisplay || !currentLayerTest || !currentCombinationDisplay) return;

    // Update pressed keys
    const keysArray = Array.from(testState.pressedKeys);
    if (keysArray.length === 0) {
        currentKeysDisplay.textContent = 'None';
        currentKeysDisplay.className = 'detection-value empty';
    } else {
        currentKeysDisplay.textContent = keysArray.join(' + ');
        currentKeysDisplay.className = 'detection-value';
    }

    // Update current layer
    currentLayerTest.textContent = testState.currentLayer;
    currentLayerTest.className = 'detection-value';

    // Update combination
    if (keysArray.length > 1) {
        const combination = keysArray.sort().join('+');
        currentCombinationDisplay.textContent = combination;
        currentCombinationDisplay.className = 'detection-value';
    } else {
        currentCombinationDisplay.textContent = 'None';
        currentCombinationDisplay.className = 'detection-value empty';
    }
}

/**
 * Test a key combination with the backend
 * @param {Array} keys - Array of pressed keys
 */
async function testWithBackend(keys) {
    if (keys.length <= 1) return; // Only test combinations

    try {
        const testData = {
            combination: keys.sort().join('+'),
            keys: keys,
            layer: testState.currentLayer,
            timestamp: new Date().toISOString()
        };

        const result = await window.electronAPI.testKeyCombination(testData);

        if (result.processed) {
            logKeyEvent('info', `Backend test: ${result.combination} → Detected successfully`);
        }
    } catch (error) {
        logKeyEvent('info', `Backend test failed: ${error.message}`);
    }
}

/**
 * Log a key event to the test log
 * @param {string} type - Event type (keydown, keyup, info, layer)
 * @param {string} message - Event message
 * @param {Object} details - Additional event details
 */
function logKeyEvent(type, message, details = null) {
    if (!keyLog) return;

    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';

    let content = `<span class="timestamp">${timestamp}</span>`;

    switch (type) {
        case 'keydown':
            content += `<span class="key-event">KEY DOWN</span><span class="key-name">${message}</span>`;
            if (details) {
                content += ` <span style="color: #999">[${details.code}]</span>`;
                if (details.ctrlKey || details.altKey || details.shiftKey || details.metaKey) {
                    const modifiers = [];
                    if (details.ctrlKey) modifiers.push('Ctrl');
                    if (details.altKey) modifiers.push('Alt');
                    if (details.shiftKey) modifiers.push('Shift');
                    if (details.metaKey) modifiers.push('Cmd');
                    content += ` <span style="color: #ffb74d">+${modifiers.join('+')}</span>`;
                }
            }
            break;
        case 'keyup':
            content += `<span class="key-event">KEY UP</span><span class="key-name">${message}</span>`;
            break;
        case 'layer':
            content += `<span class="layer-change">LAYER</span><span style="color: #f48fb1">${message}</span>`;
            break;
        case 'info':
            content += `<span style="color: #81c784">INFO</span><span style="color: #ccc">${message}</span>`;
            break;
        default:
            content += `<span style="color: #ccc">${message}</span>`;
    }

    logEntry.innerHTML = content;

    // Add to log (prepend for newest first)
    keyLog.insertBefore(logEntry, keyLog.firstChild);

    // Limit log entries to 100
    while (keyLog.children.length > 100) {
        keyLog.removeChild(keyLog.lastChild);
    }
}

/**
 * Clear the key event log
 */
function clearKeyLog() {
    if (!keyLog) return;

    keyLog.innerHTML = '<div class="log-entry"><span class="timestamp">Ready to log key events...</span></div>';
    logKeyEvent('info', 'Log cleared');
}

/**
 * Toggle recording of key events
 */
function toggleRecording() {
    if (!toggleRecordingBtn) return;

    testState.recording = !testState.recording;

    if (testState.recording) {
        toggleRecordingBtn.textContent = 'Recording';
        toggleRecordingBtn.className = 'control-button active';
        toggleRecordingBtn.setAttribute('data-recording', 'true');
        logKeyEvent('info', 'Recording resumed');
    } else {
        toggleRecordingBtn.textContent = 'Paused';
        toggleRecordingBtn.className = 'control-button inactive';
        toggleRecordingBtn.setAttribute('data-recording', 'false');
        logKeyEvent('info', 'Recording paused');

        // Clear current pressed keys
        testState.pressedKeys.clear();
        updateCurrentDetection();
    }
}

// ====== KEYBOARD LAYOUT DETECTION ======

/**
 * Initialize keyboard layout detection
 */
function initializeKeyboardLayout() {
    // Detect initial layout
    detectKeyboardLayout();

    // Set up keyboard preview interactivity
    setupKeyboardPreview();
}

/**
 * Detect the current keyboard layout and system information
 */
async function detectKeyboardLayout() {
    if (!detectedLayoutSpan) return;

    try {
        // Get system information from main process
        const systemInfo = await window.electronAPI.getSystemKeyboardInfo();

        // Combine browser and system detection
        const layout = detectLayoutFromSystem(systemInfo);
        const language = detectLanguageFromSystem(systemInfo);
        const inputSource = detectInputSourceFromSystem(systemInfo);
        const keyboardType = detectKeyboardTypeFromSystem(systemInfo);

        // Update the display
        updateLayoutDisplay(layout, language, inputSource, keyboardType);

        console.log('System keyboard info:', systemInfo);
    } catch (error) {
        console.error('Error detecting keyboard layout:', error);

        // Fallback to browser-only detection
        const layout = detectLayoutFromBrowser();
        const language = detectLanguageFromBrowser();
        const inputSource = detectInputSource();
        const keyboardType = detectKeyboardType();
        updateLayoutDisplay(layout, language, inputSource, keyboardType);
    }
}

/**
 * Detect keyboard layout from system information
 * @param {Object} systemInfo - System information from main process
 * @returns {string} Detected layout
 */
function detectLayoutFromSystem(systemInfo) {
    const { locale, systemLocale, platform } = systemInfo;

    // Enhanced layout detection with system information
    const layoutMappings = {
        'en-US': 'QWERTY (US English)',
        'en-GB': 'QWERTY (UK English)',
        'en-AU': 'QWERTY (Australian English)',
        'en-CA': 'QWERTY (Canadian English)',
        'fr-FR': 'AZERTY (French)',
        'fr-CA': 'QWERTY (Canadian French)',
        'de-DE': 'QWERTZ (German)',
        'de-AT': 'QWERTZ (Austrian German)',
        'de-CH': 'QWERTZ (Swiss German)',
        'es-ES': 'QWERTY (Spanish)',
        'es-MX': 'QWERTY (Mexican Spanish)',
        'it-IT': 'QWERTY (Italian)',
        'pt-BR': 'QWERTY (Brazilian Portuguese)',
        'pt-PT': 'QWERTY (Portuguese)',
        'ru-RU': 'ЙЦУКЕН (Russian)',
        'ja-JP': 'QWERTY (Japanese)',
        'ko-KR': 'QWERTY (Korean)',
        'zh-CN': 'QWERTY (Chinese Simplified)',
        'zh-TW': 'QWERTY (Chinese Traditional)',
        'ar-SA': 'QWERTY (Arabic)',
        'he-IL': 'QWERTY (Hebrew)',
        'th-TH': 'QWERTY (Thai)',
        'vi-VN': 'QWERTY (Vietnamese)',
        'tr-TR': 'QWERTY (Turkish)',
        'pl-PL': 'QWERTY (Polish)',
        'cs-CZ': 'QWERTY (Czech)',
        'hu-HU': 'QWERTY (Hungarian)',
        'ro-RO': 'QWERTY (Romanian)',
        'bg-BG': 'QWERTY (Bulgarian)',
        'hr-HR': 'QWERTY (Croatian)',
        'sk-SK': 'QWERTY (Slovak)',
        'sl-SI': 'QWERTY (Slovenian)',
        'et-EE': 'QWERTY (Estonian)',
        'lv-LV': 'QWERTY (Latvian)',
        'lt-LT': 'QWERTY (Lithuanian)',
        'da-DK': 'QWERTY (Danish)',
        'sv-SE': 'QWERTY (Swedish)',
        'no-NO': 'QWERTY (Norwegian)',
        'fi-FI': 'QWERTY (Finnish)',
        'is-IS': 'QWERTY (Icelandic)',
        'nl-NL': 'QWERTY (Dutch)',
        'nl-BE': 'AZERTY (Belgian Dutch)'
    };

    const detectedLayout = layoutMappings[systemLocale] || layoutMappings[locale] || 'QWERTY (Unknown)';

    // Add platform information
    let platformSuffix = '';
    if (platform === 'darwin') {
        platformSuffix = ' - macOS';
    } else if (platform === 'win32') {
        platformSuffix = ' - Windows';
    } else if (platform === 'linux') {
        platformSuffix = ' - Linux';
    }

    return detectedLayout + platformSuffix;
}

/**
 * Detect language from system information
 * @param {Object} systemInfo - System information
 * @returns {Object} Language information
 */
function detectLanguageFromSystem(systemInfo) {
    const { locale, systemLocale, preferredLanguages } = systemInfo;

    return {
        primary: systemLocale || locale,
        preferred: preferredLanguages?.join(', ') || locale,
        all: preferredLanguages || [locale]
    };
}

/**
 * Detect input source from system information
 * @param {Object} systemInfo - System information
 * @returns {string} Input source info
 */
function detectInputSourceFromSystem(systemInfo) {
    const { platform, osType, osRelease } = systemInfo;

    if (platform === 'darwin') {
        return `macOS Input Source (${osRelease})`;
    } else if (platform === 'win32') {
        return `Windows Input Method (${osType} ${osRelease})`;
    } else if (platform === 'linux') {
        return `Linux Input Method (${osType} ${osRelease})`;
    } else {
        return `${osType} Input Source (${osRelease})`;
    }
}

/**
 * Detect keyboard type from system information
 * @param {Object} systemInfo - System information
 * @returns {string} Keyboard type
 */
function detectKeyboardTypeFromSystem(systemInfo) {
    const { platform, arch } = systemInfo;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile) {
        return 'Virtual Keyboard';
    } else if (platform === 'darwin') {
        return `Apple Keyboard (${arch})`;
    } else if (platform === 'win32') {
        return `Windows Keyboard (${arch})`;
    } else if (platform === 'linux') {
        return `Linux Keyboard (${arch})`;
    } else {
        return `Standard Keyboard (${arch})`;
    }
}

/**
 * Detect keyboard layout from browser APIs (fallback)
 * @returns {string} Detected layout
 */
function detectLayoutFromBrowser() {
    // Try to detect from navigator.keyboard (experimental)
    if ('keyboard' in navigator && 'getLayoutMap' in navigator.keyboard) {
        // This is experimental and may not be available
        navigator.keyboard.getLayoutMap().then(layoutMap => {
            console.log('Keyboard layout map:', layoutMap);
        }).catch(err => {
            console.log('Keyboard API not available:', err);
        });
    }

    // Fallback to language detection and common assumptions
    const language = navigator.language || navigator.userLanguage;

    // Common layout mappings
    const layoutMappings = {
        'en-US': 'QWERTY (US)',
        'en-GB': 'QWERTY (UK)',
        'en-AU': 'QWERTY (Australian)',
        'fr-FR': 'AZERTY (French)',
        'de-DE': 'QWERTZ (German)',
        'es-ES': 'QWERTY (Spanish)',
        'it-IT': 'QWERTY (Italian)',
        'pt-BR': 'QWERTY (Brazilian)',
        'ru-RU': 'ЙЦУКЕН (Russian)',
        'ja-JP': 'QWERTY (Japanese)',
        'ko-KR': 'QWERTY (Korean)',
        'zh-CN': 'QWERTY (Chinese Simplified)',
        'zh-TW': 'QWERTY (Chinese Traditional)'
    };

    return layoutMappings[language] || 'QWERTY (Unknown)';
}

/**
 * Detect language from browser
 * @returns {string} Detected language
 */
function detectLanguageFromBrowser() {
    const language = navigator.language || navigator.userLanguage;
    const languages = navigator.languages || [language];

    return {
        primary: language,
        all: languages.join(', ')
    };
}

/**
 * Detect input source information
 * @returns {string} Input source info
 */
function detectInputSource() {
    // Check for macOS specific information
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const isWindows = navigator.platform.toUpperCase().indexOf('WIN') >= 0;
    const isLinux = navigator.platform.toUpperCase().indexOf('LINUX') >= 0;

    if (isMac) {
        return 'macOS Input Source';
    } else if (isWindows) {
        return 'Windows Input Method';
    } else if (isLinux) {
        return 'Linux Input Method';
    } else {
        return 'Unknown Input Source';
    }
}

/**
 * Detect keyboard type
 * @returns {string} Keyboard type
 */
function detectKeyboardType() {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile) {
        return 'Virtual Keyboard';
    } else if (isMac) {
        return 'Apple Keyboard';
    } else {
        return 'Standard Keyboard';
    }
}

/**
 * Update the layout display with detected information
 * @param {string} layout - Detected layout
 * @param {Object} language - Language information
 * @param {string} inputSource - Input source
 * @param {string} keyboardType - Keyboard type
 */
function updateLayoutDisplay(layout, language, inputSource, keyboardType) {
    if (detectedLayoutSpan) {
        detectedLayoutSpan.textContent = layout;
        detectedLayoutSpan.className = 'detection-value';
    }

    if (detectedLanguageSpan) {
        detectedLanguageSpan.textContent = language.primary || language;
        detectedLanguageSpan.className = 'detection-value';

        // Set tooltip with additional language info
        const tooltip = language.preferred ?
            `Preferred languages: ${language.preferred}` :
            (language.all ? `All languages: ${language.all}` : '');
        if (tooltip) {
            detectedLanguageSpan.title = tooltip;
        }
    }

    if (inputSourceSpan) {
        inputSourceSpan.textContent = inputSource;
        inputSourceSpan.className = 'detection-value';
    }

    if (keyboardTypeSpan) {
        keyboardTypeSpan.textContent = keyboardType;
        keyboardTypeSpan.className = 'detection-value';
    }
}

/**
 * Set up keyboard preview interactivity
 */
function setupKeyboardPreview() {
    if (!keyboardPreview) return;

    const keys = keyboardPreview.querySelectorAll('.key');

    keys.forEach(key => {
        const keyData = key.getAttribute('data-key');

        key.addEventListener('click', () => {
            // Simulate a key press for testing
            highlightKey(keyData);
            logKeyPreviewEvent(keyData);
        });

        key.addEventListener('mouseenter', () => {
            key.style.transform = 'translateY(-2px) scale(1.05)';
        });

        key.addEventListener('mouseleave', () => {
            key.style.transform = '';
        });
    });

    // Listen for actual key presses when keymap tab is active
    document.addEventListener('keydown', handleKeyboardPreviewKeyDown);
    document.addEventListener('keyup', handleKeyboardPreviewKeyUp);
}

/**
 * Handle key down for keyboard preview
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleKeyboardPreviewKeyDown(event) {
    // Only highlight if keymap tab is active
    const keymapTab = document.getElementById('keymap');
    if (!keymapTab || !keymapTab.classList.contains('active')) return;

    const keyName = getKeyNameForPreview(event);
    if (keyName) {
        highlightKey(keyName);
    }
}

/**
 * Handle key up for keyboard preview
 * @param {KeyboardEvent} event - Keyboard event
 */
function handleKeyboardPreviewKeyUp(event) {
    const keymapTab = document.getElementById('keymap');
    if (!keymapTab || !keymapTab.classList.contains('active')) return;

    const keyName = getKeyNameForPreview(event);
    if (keyName) {
        unhighlightKey(keyName);
    }
}

/**
 * Get key name for preview highlighting
 * @param {KeyboardEvent} event - Keyboard event
 * @returns {string|null} Key name for preview
 */
function getKeyNameForPreview(event) {
    const keyMappings = {
        'Escape': 'Escape',
        'F1': 'F1', 'F2': 'F2', 'F3': 'F3', 'F4': 'F4',
        'F5': 'F5', 'F6': 'F6', 'F7': 'F7', 'F8': 'F8',
        'F9': 'F9', 'F10': 'F10', 'F11': 'F11', 'F12': 'F12',
        'Backquote': '`',
        'Digit1': '1', 'Digit2': '2', 'Digit3': '3', 'Digit4': '4', 'Digit5': '5',
        'Digit6': '6', 'Digit7': '7', 'Digit8': '8', 'Digit9': '9', 'Digit0': '0',
        'Minus': '-', 'Equal': '=', 'Backspace': 'Backspace',
        'Tab': 'Tab',
        'KeyQ': 'q', 'KeyW': 'w', 'KeyE': 'e', 'KeyR': 'r', 'KeyT': 't',
        'KeyY': 'y', 'KeyU': 'u', 'KeyI': 'i', 'KeyO': 'o', 'KeyP': 'p',
        'BracketLeft': '[', 'BracketRight': ']', 'Backslash': '\\',
        'CapsLock': 'CapsLock',
        'KeyA': 'a', 'KeyS': 's', 'KeyD': 'd', 'KeyF': 'f', 'KeyG': 'g',
        'KeyH': 'h', 'KeyJ': 'j', 'KeyK': 'k', 'KeyL': 'l',
        'Semicolon': ';', 'Quote': "'", 'Enter': 'Enter',
        'ShiftLeft': 'Shift', 'ShiftRight': 'Shift',
        'KeyZ': 'z', 'KeyX': 'x', 'KeyC': 'c', 'KeyV': 'v', 'KeyB': 'b',
        'KeyN': 'n', 'KeyM': 'm', 'Comma': ',', 'Period': '.', 'Slash': '/',
        'ControlLeft': 'Control', 'ControlRight': 'Control',
        'AltLeft': 'Alt', 'AltRight': 'Alt',
        'MetaLeft': 'Meta', 'MetaRight': 'Meta',
        'Space': 'Space'
    };

    return keyMappings[event.code] || null;
}

/**
 * Highlight a key in the preview
 * @param {string} keyName - Key to highlight
 */
function highlightKey(keyName) {
    const keyElement = keyboardPreview?.querySelector(`[data-key="${keyName}"]`);
    if (keyElement) {
        keyElement.classList.add('active');

        // Add pressed indicator
        if (!keyElement.querySelector('.key-pressed-indicator')) {
            const indicator = document.createElement('div');
            indicator.className = 'key-pressed-indicator';
            keyElement.appendChild(indicator);
        }
        keyElement.classList.add('pressed');
    }
}

/**
 * Remove highlight from a key in the preview
 * @param {string} keyName - Key to unhighlight
 */
function unhighlightKey(keyName) {
    const keyElement = keyboardPreview?.querySelector(`[data-key="${keyName}"]`);
    if (keyElement) {
        keyElement.classList.remove('active', 'pressed');
    }
}

/**
 * Log a key preview event
 * @param {string} keyName - Key that was clicked/pressed
 */
function logKeyPreviewEvent(keyName) {
    console.log(`Key preview: ${keyName}`);
}

/**
 * Test the current keyboard layout
 */
function testKeyboardLayout() {
    if (!testLayoutBtn) return;

    // Switch to test keys tab and show a message
    switchTab('test-keys');

    // Add a message to the test log
    setTimeout(() => {
        if (typeof logKeyEvent === 'function') {
            logKeyEvent('info', 'Layout test activated - press keys to verify detection');
            logKeyEvent('info', 'Check if detected layout matches your actual keyboard');
        }
    }, 500);
}

/**
 * Check keyboard tracking permissions
 */
async function checkKeyboardPermissions() {
    try {
        const result = await window.electronAPI.checkPermissions();

        if (result.needsPermissions && !result.hasAccessibilityPermissions) {
            showPermissionWarning(result.instructions);
        }
    } catch (error) {
        console.error('Failed to check permissions:', error);
    }
}

/**
 * Show permission warning message
 * @param {string} instructions - Instructions for granting permissions
 */
function showPermissionWarning(instructions) {
    // Create a warning banner
    const banner = document.createElement('div');
    banner.className = 'permission-warning';
    // Create elements safely
    const warningContent = document.createElement('div');
    warningContent.className = 'warning-content';

    const title = document.createElement('h3');
    title.textContent = '⚠️ Accessibility Permissions Required';

    const message = document.createElement('p');
    message.textContent = instructions; // Safe - uses textContent

    const dismissBtn = document.createElement('button');
    dismissBtn.id = 'dismiss-warning';
    dismissBtn.className = 'btn';
    dismissBtn.textContent = 'Dismiss';

    const checkAgainBtn = document.createElement('button');
    checkAgainBtn.id = 'check-permissions-again';
    checkAgainBtn.className = 'btn btn-primary';
    checkAgainBtn.textContent = 'Check Again';

    warningContent.appendChild(title);
    warningContent.appendChild(message);
    warningContent.appendChild(dismissBtn);
    warningContent.appendChild(checkAgainBtn);

    banner.appendChild(warningContent);

    // Insert at the top of the main content
    const main = document.querySelector('main');
    if (main) {
        main.insertBefore(banner, main.firstChild);
    }

    // Event listeners are already attached to the created elements

    // Add event listeners to the created buttons
    dismissBtn.addEventListener('click', () => banner.remove());
    checkAgainBtn.addEventListener('click', async () => {
        banner.remove();
        await checkKeyboardPermissions();
    });
}

// Listen for keyboard tracking errors
window.electronAPI.onKeyboardTrackingError((error) => {
    console.error('Keyboard tracking error:', error);

    if (error.needsPermissions) {
        showPermissionWarning(error.instructions);
    } else {
        // Show general error message
        const errorBanner = document.createElement('div');
        errorBanner.className = 'error-banner';

        const errorContent = document.createElement('div');
        errorContent.className = 'error-content';

        const title = document.createElement('h3');
        title.textContent = '❌ Keyboard Tracking Error';

        const message = document.createElement('p');
        message.textContent = error.error; // Safe - uses textContent

        const dismissButton = document.createElement('button');
        dismissButton.className = 'btn';
        dismissButton.textContent = 'Dismiss';
        dismissButton.addEventListener('click', () => errorBanner.remove()); // Safe event handler

        errorContent.appendChild(title);
        errorContent.appendChild(message);
        errorContent.appendChild(dismissButton);
        errorBanner.appendChild(errorContent);

        const main = document.querySelector('main');
        if (main) {
            main.insertBefore(errorBanner, main.firstChild);
        }
    }
});
