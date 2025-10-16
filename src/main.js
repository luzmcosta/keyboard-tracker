const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { KeyboardTracker } = require('./keyboard-tracker');
const { DatabaseManager } = require('./database-json');

/**
 * Main application class for the Keyboard Tracker Electron app
 */
class KeyboardTrackerApp {
  constructor() {
    /** @type {BrowserWindow|null} */
    this.mainWindow = null;

    /** @type {DatabaseManager} */
    this.databaseManager = new DatabaseManager();

    /** @type {KeyboardTracker} */
    this.keyboardTracker = new KeyboardTracker(this.databaseManager);
  }

  /**
   * Initialize the application
   * @returns {Promise<void>}
   */
  async initialize() {
    await app.whenReady();

    // Initialize database
    await this.databaseManager.initialize();

    // Create main window
    this.createMainWindow();

    // Set up IPC handlers
    this.setupIpcHandlers();

    // Start keyboard tracking (after IPC handlers are set up)
    await this.startKeyboardTracking();

    // Handle app events
    this.setupAppEvents();
  }

  /**
   * Create the main application window
   * @private
   */
  createMainWindow() {
    this.mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      },
      titleBarStyle: 'hiddenInset',
      show: false
    });

    this.mainWindow.loadFile(path.join(__dirname, '../assets/index.html'));

    this.mainWindow.once('ready-to-show', () => {
      this.mainWindow?.show();
    });

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });
  }

  /**
   * Set up IPC handlers for communication with renderer process
   * @private
   */
  setupIpcHandlers() {
    ipcMain.handle('get-keyboard-stats', async () => {
      return await this.databaseManager.getKeyboardStats();
    });

    ipcMain.handle('get-daily-usage', async (event, date) => {
      return await this.databaseManager.getDailyUsage(date);
    });

    ipcMain.handle('get-key-combinations', async () => {
      return await this.databaseManager.getTopKeyCombinations();
    });

    ipcMain.handle('get-keymap-config', async () => {
      return await this.databaseManager.getKeymapConfig();
    });

    ipcMain.handle('update-keymap-config', async (event, config) => {
      return await this.databaseManager.updateKeymapConfig(config);
    });

    ipcMain.handle('export-data', async () => {
      return await this.databaseManager.exportData();
    });

    ipcMain.handle('test-key-combination', async (event, data) => {
      // For testing purposes, we'll just return the data back with additional info
      return {
        ...data,
        timestamp: new Date().toISOString(),
        processed: true,
        detected: true
      };
    });

    ipcMain.handle('get-system-keyboard-info', async () => {
      // Get system-level keyboard information
      const os = require('os');

      return {
        platform: process.platform,
        arch: process.arch,
        osType: os.type(),
        osRelease: os.release(),
        locale: app.getLocale(),
        systemLocale: app.getSystemLocale ? app.getSystemLocale() : app.getLocale(),
        preferredLanguages: app.getPreferredSystemLanguages ? app.getPreferredSystemLanguages() : [app.getLocale()],
        timestamp: new Date().toISOString()
      };
    });

    ipcMain.handle('check-permissions', async () => {
      // On macOS, we need accessibility permissions for global key monitoring
      if (process.platform === 'darwin') {
        return {
          hasAccessibilityPermissions: true, // We can't actually check this programmatically
          needsPermissions: true,
          instructions: 'Please ensure this app has accessibility permissions in System Preferences > Security & Privacy > Privacy > Accessibility'
        };
      }
      return { hasAccessibilityPermissions: true, needsPermissions: false };
    });
  }

  /**
   * Start keyboard tracking with error handling
   * @private
   */
  async startKeyboardTracking() {
    try {
      this.keyboardTracker.startTracking();
      console.log('✅ Keyboard tracking started successfully');
    } catch (error) {
      console.error('❌ Failed to start keyboard tracking:', error.message);

      // Send error to renderer process
      if (this.mainWindow && this.mainWindow.webContents) {
        this.mainWindow.webContents.send('keyboard-tracking-error', {
          error: error.message,
          needsPermissions: process.platform === 'darwin',
          instructions: process.platform === 'darwin'
            ? 'This app needs accessibility permissions to monitor keyboard input. Please go to System Preferences > Security & Privacy > Privacy > Accessibility and add this app.'
            : 'Failed to initialize keyboard monitoring.'
        });
      }
    }
  }

  /**
   * Set up application event handlers
   * @private
   */
  setupAppEvents() {
    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        this.keyboardTracker.stopTracking();
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createMainWindow();
      }
    });

    app.on('before-quit', () => {
      this.keyboardTracker.stopTracking();
    });
  }
}

// Initialize and run the app
const keyboardApp = new KeyboardTrackerApp();
keyboardApp.initialize().catch(console.error);
