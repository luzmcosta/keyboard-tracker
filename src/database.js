const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

/**
 * Database manager for storing keyboard tracking data
 */
class DatabaseManager {
  constructor() {
    /** @type {Database.Database|null} */
    this.db = null;

    /** @type {string} */
    this.dbPath = path.join(app.getPath('userData'), 'keyboard-tracker.db');
  }

  /**
   * Initialize the database and create tables
   * @returns {Promise<void>}
   */
  async initialize() {
    this.db = new Database(this.dbPath);

    // Enable WAL mode for better performance
    this.db.pragma('journal_mode = WAL');

    this.createTables();
    this.createIndexes();

    console.log('Database initialized at:', this.dbPath);
  }

  /**
   * Create database tables
   * @private
   */
  createTables() {
    // Key combinations table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS key_combinations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        combination TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        layer INTEGER DEFAULT 0,
        date TEXT NOT NULL,
        count INTEGER DEFAULT 1
      )
    `);

    // Single keys table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS single_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key_name TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        layer INTEGER DEFAULT 0,
        date TEXT NOT NULL
      )
    `);

    // Layer changes table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS layer_changes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        layer INTEGER NOT NULL,
        timestamp TEXT NOT NULL,
        date TEXT NOT NULL
      )
    `);

    // Keymap configurations table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS keymap_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        config_data TEXT NOT NULL,
        created_at TEXT NOT NULL,
        is_active INTEGER DEFAULT 0
      )
    `);

    // Daily usage summary table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daily_usage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT UNIQUE NOT NULL,
        total_keys INTEGER DEFAULT 0,
        total_combinations INTEGER DEFAULT 0,
        most_used_key TEXT,
        most_used_combination TEXT,
        active_layers TEXT
      )
    `);
  }

  /**
   * Create database indexes for better performance
   * @private
   */
  createIndexes() {
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_key_combinations_date ON key_combinations(date);
      CREATE INDEX IF NOT EXISTS idx_key_combinations_combination ON key_combinations(combination);
      CREATE INDEX IF NOT EXISTS idx_single_keys_date ON single_keys(date);
      CREATE INDEX IF NOT EXISTS idx_single_keys_key ON single_keys(key_name);
      CREATE INDEX IF NOT EXISTS idx_layer_changes_date ON layer_changes(date);
    `);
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

    const stmt = this.db.prepare(`
      INSERT INTO key_combinations (combination, timestamp, layer, date, count)
      VALUES (?, ?, ?, ?, ?)
    `);

    stmt.run(data.combination, data.timestamp, data.layer, date, data.count);
    this.updateDailyUsage(date);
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

    const stmt = this.db.prepare(`
      INSERT INTO single_keys (key_name, timestamp, layer, date)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(data.key, data.timestamp, data.layer, date);
    this.updateDailyUsage(date);
  }

  /**
   * Record a layer change
   * @param {Object} data - Layer change data
   * @param {number} data.layer - New layer number
   * @param {string} data.timestamp - ISO timestamp
   */
  recordLayerChange(data) {
    const date = new Date(data.timestamp).toISOString().split('T')[0];

    const stmt = this.db.prepare(`
      INSERT INTO layer_changes (layer, timestamp, date)
      VALUES (?, ?, ?)
    `);

    stmt.run(data.layer, data.timestamp, date);
  }

  /**
   * Update daily usage summary
   * @param {string} date - Date in YYYY-MM-DD format
   * @private
   */
  updateDailyUsage(date) {
    const keyCount = this.db.prepare(`
      SELECT COUNT(*) as count FROM single_keys WHERE date = ?
    `).get(date)?.count || 0;

    const combinationCount = this.db.prepare(`
      SELECT COUNT(*) as count FROM key_combinations WHERE date = ?
    `).get(date)?.count || 0;

    const mostUsedKey = this.db.prepare(`
      SELECT key_name, COUNT(*) as count FROM single_keys
      WHERE date = ? GROUP BY key_name ORDER BY count DESC LIMIT 1
    `).get(date)?.key_name || '';

    const mostUsedCombination = this.db.prepare(`
      SELECT combination, COUNT(*) as count FROM key_combinations
      WHERE date = ? GROUP BY combination ORDER BY count DESC LIMIT 1
    `).get(date)?.combination || '';

    const activeLayers = this.db.prepare(`
      SELECT DISTINCT layer FROM layer_changes WHERE date = ?
    `).all(date).map(row => row.layer).join(',');

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO daily_usage
      (date, total_keys, total_combinations, most_used_key, most_used_combination, active_layers)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(date, keyCount, combinationCount, mostUsedKey, mostUsedCombination, activeLayers);
  }

  /**
   * Get keyboard statistics
   * @returns {Object} Keyboard statistics
   */
  getKeyboardStats() {
    const totalKeys = this.db.prepare('SELECT COUNT(*) as count FROM single_keys').get()?.count || 0;
    const totalCombinations = this.db.prepare('SELECT COUNT(*) as count FROM key_combinations').get()?.count || 0;
    const totalDays = this.db.prepare('SELECT COUNT(DISTINCT date) as count FROM daily_usage').get()?.count || 0;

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
   * @returns {Object} Daily usage data
   */
  getDailyUsage(date) {
    return this.db.prepare(`
      SELECT * FROM daily_usage WHERE date = ?
    `).get(date) || null;
  }

  /**
   * Get top key combinations
   * @param {number} limit - Number of results to return
   * @returns {Array} Top key combinations
   */
  getTopKeyCombinations(limit = 20) {
    return this.db.prepare(`
      SELECT combination, COUNT(*) as count, MAX(timestamp) as last_used
      FROM key_combinations
      GROUP BY combination
      ORDER BY count DESC
      LIMIT ?
    `).all(limit);
  }

  /**
   * Get keymap configuration
   * @returns {Object|null} Current keymap configuration
   */
  getKeymapConfig() {
    return this.db.prepare(`
      SELECT * FROM keymap_configs WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1
    `).get() || null;
  }

  /**
   * Update keymap configuration
   * @param {Object} config - Keymap configuration
   * @returns {boolean} Success status
   */
  updateKeymapConfig(config) {
    try {
      // Deactivate current config
      this.db.prepare('UPDATE keymap_configs SET is_active = 0').run();

      // Insert new config
      const stmt = this.db.prepare(`
        INSERT INTO keymap_configs (name, config_data, created_at, is_active)
        VALUES (?, ?, ?, 1)
      `);

      stmt.run(config.name, JSON.stringify(config.data), new Date().toISOString());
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
    const keyCombinations = this.db.prepare('SELECT * FROM key_combinations ORDER BY timestamp').all();
    const singleKeys = this.db.prepare('SELECT * FROM single_keys ORDER BY timestamp').all();
    const layerChanges = this.db.prepare('SELECT * FROM layer_changes ORDER BY timestamp').all();
    const dailyUsage = this.db.prepare('SELECT * FROM daily_usage ORDER BY date').all();
    const keymapConfigs = this.db.prepare('SELECT * FROM keymap_configs ORDER BY created_at').all();

    return {
      exportDate: new Date().toISOString(),
      keyCombinations,
      singleKeys,
      layerChanges,
      dailyUsage,
      keymapConfigs
    };
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

module.exports = { DatabaseManager };
