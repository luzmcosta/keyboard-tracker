const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script for secure communication between main and renderer processes
 */

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  /**
   * Get keyboard statistics
   * @returns {Promise<Object>} Keyboard statistics
   */
  getKeyboardStats: () => ipcRenderer.invoke('get-keyboard-stats'),

  /**
   * Get daily usage for a specific date
   * @param {string} date - Date in YYYY-MM-DD format
   * @returns {Promise<Object>} Daily usage data
   */
  getDailyUsage: (date) => ipcRenderer.invoke('get-daily-usage', date),

  /**
   * Get top key combinations
   * @returns {Promise<Array>} Array of key combinations with usage counts
   */
  getKeyCombinations: () => ipcRenderer.invoke('get-key-combinations'),

  /**
   * Get current keymap configuration
   * @returns {Promise<Object>} Keymap configuration
   */
  getKeymapConfig: () => ipcRenderer.invoke('get-keymap-config'),

  /**
   * Update keymap configuration
   * @param {Object} config - New keymap configuration
   * @returns {Promise<boolean>} Success status
   */
  updateKeymapConfig: (config) => ipcRenderer.invoke('update-keymap-config', config),

  /**
   * Export all tracking data
   * @returns {Promise<Object>} Exported data
   */
  exportData: () => ipcRenderer.invoke('export-data'),

  /**
   * Test a key combination
   * @param {Object} data - Key combination test data
   * @returns {Promise<Object>} Test result
   */
  testKeyCombination: (data) => ipcRenderer.invoke('test-key-combination', data),

  /**
   * Get system keyboard information
   * @returns {Promise<Object>} System keyboard info
   */
  getSystemKeyboardInfo: () => ipcRenderer.invoke('get-system-keyboard-info'),

  /**
   * Check keyboard tracking permissions
   * @returns {Promise<Object>} Permission status
   */
  checkPermissions: () => ipcRenderer.invoke('check-permissions'),

  /**
   * Listen for keyboard tracking errors
   * @param {Function} callback - Error callback function
   */
  onKeyboardTrackingError: (callback) => {
    ipcRenderer.on('keyboard-tracking-error', (event, error) => callback(error));
  }
});
