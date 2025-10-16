const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

/**
 * Simple JSON-based database manager for storing keyboard tracking data
 */
class DatabaseManager {
  constructor() {
    /** @type {string} */
    this.dataDir = path.join(app.getPath('userData'), 'keyboard-data');

    /** @type {Object} */
    this.data = {
      keyCombinations: [],
      singleKeys: [],
      layerChanges: [],
      keymapConfigs: [],
      dailyUsage: []
    };

    /** @type {boolean} */
    this.initialized = false;
  }

  /**
   * Initialize the database and load existing data
   * @returns {Promise<void>}
   */
  async initialize() {
    try {
      // Create data directory with restricted permissions (700 = owner only)
      await fs.mkdir(this.dataDir, { recursive: true, mode: 0o700 });

      // Verify directory permissions for security
      await this.verifyDirectoryPermissions();

      // Load existing data
      await this.loadData();

      this.initialized = true;
      console.log('Database initialized at:', this.dataDir);
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  /**
   * Verify directory permissions are secure
   * @private
   * @returns {Promise<void>}
   */
  async verifyDirectoryPermissions() {
    try {
      const stats = await fs.stat(this.dataDir);
      const permissions = stats.mode & parseInt('777', 8);

      // Warn if permissions are too permissive (readable by others)
      if (permissions & parseInt('044', 8)) {
        console.warn('Warning: Database directory has permissive permissions. Data may be readable by other users.');

        // Try to fix permissions
        try {
          await fs.chmod(this.dataDir, 0o700);
          console.log('Fixed directory permissions to owner-only access.');
        } catch (chmodError) {
          console.warn('Could not fix directory permissions:', chmodError.message);
        }
      }
    } catch (error) {
      console.warn('Could not verify directory permissions:', error.message);
    }
  }

  /**
   * Load data from JSON files
   * @private
   */
  async loadData() {
    const dataFiles = Object.keys(this.data);

    for (const fileName of dataFiles) {
      const filePath = path.join(this.dataDir, `${fileName}.json`);
      try {
        const fileContent = await fs.readFile(filePath, 'utf8');
        this.data[fileName] = JSON.parse(fileContent);
      } catch (error) {
        // File doesn't exist or is corrupted, start with empty array
        this.data[fileName] = [];
        console.log(`Creating new ${fileName} data file`);
      }
    }
  }

  /**
   * Save data to JSON files with secure permissions
   * @private
   */
  async saveData() {
    for (const [fileName, data] of Object.entries(this.data)) {
      const filePath = path.join(this.dataDir, `${fileName}.json`);
      try {
        // Write with secure permissions (600 = owner read/write only)
        await fs.writeFile(filePath, JSON.stringify(data, null, 2), { mode: 0o600 });

        // Verify file permissions after creation
        await this.verifyFilePermissions(filePath);
      } catch (error) {
        console.error(`Error saving ${fileName}:`, error);
      }
    }
  }

  /**
   * Verify file permissions are secure
   * @private
   * @param {string} filePath - Path to file to check
   */
  async verifyFilePermissions(filePath) {
    try {
      const stats = await fs.stat(filePath);
      const permissions = stats.mode & parseInt('777', 8);

      // Check if file is readable by others (world or group readable)
      if (permissions & parseInt('044', 8)) {
        console.warn(`Warning: File ${path.basename(filePath)} has permissive permissions.`);

        // Try to fix permissions
        try {
          await fs.chmod(filePath, 0o600);
          console.log(`Fixed permissions for ${path.basename(filePath)} to owner-only access.`);
        } catch (chmodError) {
          console.warn(`Could not fix file permissions for ${path.basename(filePath)}:`, chmodError.message);
        }
      }
    } catch (error) {
      // File might not exist yet, which is okay
      if (error.code !== 'ENOENT') {
        console.warn(`Could not verify permissions for ${path.basename(filePath)}:`, error.message);
      }
    }
  }

  /**
   * Record a key combination
   * @param {Object} data - Key combination data
   * @param {string} data.combination - Key combination string
   * @param {string} data.timestamp - ISO timestamp
   * @param {number} data.layer - Keyboard layer
   * @param {number} data.count - Number of times pressed
   */
  recordKeyCombination(data) {
    const date = new Date(data.timestamp).toISOString().split('T')[0];

    const record = {
      id: Date.now() + Math.random(),
      combination: data.combination,
      timestamp: data.timestamp,
      layer: data.layer,
      date: date,
      count: data.count
    };

    this.data.keyCombinations.push(record);
    this.updateDailyUsage(date);
    this.saveData(); // Auto-save after each record
  }

  /**
   * Record a single key press
   * @param {Object} data - Single key data
   * @param {string} data.key - Key name
   * @param {string} data.timestamp - ISO timestamp
   * @param {number} data.layer - Keyboard layer
   */
  recordSingleKey(data) {
    const date = new Date(data.timestamp).toISOString().split('T')[0];

    const record = {
      id: Date.now() + Math.random(),
      key_name: data.key,
      timestamp: data.timestamp,
      layer: data.layer,
      date: date
    };

    this.data.singleKeys.push(record);
    this.updateDailyUsage(date);
    this.saveData(); // Auto-save after each record
  }

  /**
   * Record a layer change
   * @param {Object} data - Layer change data
   * @param {number} data.layer - New layer number
   * @param {string} data.timestamp - ISO timestamp
   */
  recordLayerChange(data) {
    const date = new Date(data.timestamp).toISOString().split('T')[0];

    const record = {
      id: Date.now() + Math.random(),
      layer: data.layer,
      timestamp: data.timestamp,
      date: date
    };

    this.data.layerChanges.push(record);
    this.saveData(); // Auto-save after each record
  }

  /**
   * Update daily usage summary
   * @param {string} date - Date in YYYY-MM-DD format
   * @private
   */
  updateDailyUsage(date) {
    const keyCount = this.data.singleKeys.filter(key => key.date === date).length;
    const combinationCount = this.data.keyCombinations.filter(combo => combo.date === date).length;

    // Find most used key
    const keysForDate = this.data.singleKeys.filter(key => key.date === date);
    const keyFreq = {};
    keysForDate.forEach(key => {
      keyFreq[key.key_name] = (keyFreq[key.key_name] || 0) + 1;
    });
    const mostUsedKey = Object.keys(keyFreq).reduce((a, b) => keyFreq[a] > keyFreq[b] ? a : b, '');

    // Find most used combination
    const combosForDate = this.data.keyCombinations.filter(combo => combo.date === date);
    const comboFreq = {};
    combosForDate.forEach(combo => {
      comboFreq[combo.combination] = (comboFreq[combo.combination] || 0) + combo.count;
    });
    const mostUsedCombination = Object.keys(comboFreq).reduce((a, b) => comboFreq[a] > comboFreq[b] ? a : b, '');

    // Get active layers
    const layersForDate = this.data.layerChanges.filter(change => change.date === date);
    const activeLayers = [...new Set(layersForDate.map(change => change.layer))].join(',');

    // Update or create daily usage record
    const existingIndex = this.data.dailyUsage.findIndex(usage => usage.date === date);
    const usage = {
      id: existingIndex >= 0 ? this.data.dailyUsage[existingIndex].id : Date.now() + Math.random(),
      date: date,
      total_keys: keyCount,
      total_combinations: combinationCount,
      most_used_key: mostUsedKey,
      most_used_combination: mostUsedCombination,
      active_layers: activeLayers
    };

    if (existingIndex >= 0) {
      this.data.dailyUsage[existingIndex] = usage;
    } else {
      this.data.dailyUsage.push(usage);
    }
  }

  /**
   * Get keyboard statistics
   * @returns {Object} Keyboard statistics
   */
  getKeyboardStats() {
    const totalKeys = this.data.singleKeys.length;
    const totalCombinations = this.data.keyCombinations.length;
    const totalDays = this.data.dailyUsage.length;

    return {
      totalKeys,
      totalCombinations,
      totalDays,
      averageKeysPerDay: totalDays > 0 ? Math.round(totalKeys / totalDays) : 0
    };
  }

  /**
   * Get daily usage data for a specific date
   * @param {string} date - Date in YYYY-MM-DD format
   * @returns {Object|null} Daily usage data
   */
  getDailyUsage(date) {
    return this.data.dailyUsage.find(usage => usage.date === date) || null;
  }

  /**
   * Get top key combinations
   * @param {number} limit - Number of results to return
   * @returns {Array} Top key combinations
   */
  getTopKeyCombinations(limit = 20) {
    const combinationCounts = {};
    const combinationLastUsed = {};

    this.data.keyCombinations.forEach(combo => {
      combinationCounts[combo.combination] = (combinationCounts[combo.combination] || 0) + combo.count;
      if (!combinationLastUsed[combo.combination] || combo.timestamp > combinationLastUsed[combo.combination]) {
        combinationLastUsed[combo.combination] = combo.timestamp;
      }
    });

    return Object.entries(combinationCounts)
      .map(([combination, count]) => ({
        combination,
        count,
        last_used: combinationLastUsed[combination]
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  /**
   * Get keymap configuration
   * @returns {Object|null} Current keymap configuration
   */
  getKeymapConfig() {
    const activeConfigs = this.data.keymapConfigs.filter(config => config.is_active);
    return activeConfigs.length > 0 ? activeConfigs[activeConfigs.length - 1] : null;
  }

  /**
   * Update keymap configuration
   * @param {Object} config - Keymap configuration
   * @returns {boolean} Success status
   */
  updateKeymapConfig(config) {
    try {
      // Deactivate current configs
      this.data.keymapConfigs.forEach(cfg => cfg.is_active = false);

      // Add new config
      const newConfig = {
        id: Date.now() + Math.random(),
        name: config.name,
        config_data: JSON.stringify(config.data),
        created_at: new Date().toISOString(),
        is_active: true
      };

      this.data.keymapConfigs.push(newConfig);
      this.saveData();
      return true;
    } catch (error) {
      console.error('Error updating keymap config:', error);
      return false;
    }
  }

  /**
   * Export all data as JSON
   * @returns {Object} Exported data
   */
  exportData() {
    return {
      exportDate: new Date().toISOString(),
      keyCombinations: this.data.keyCombinations,
      singleKeys: this.data.singleKeys,
      layerChanges: this.data.layerChanges,
      dailyUsage: this.data.dailyUsage,
      keymapConfigs: this.data.keymapConfigs
    };
  }

  /**
   * Close database (cleanup if needed)
   */
  close() {
    // Save final data
    if (this.initialized) {
      this.saveData();
    }
  }
}

module.exports = { DatabaseManager };
