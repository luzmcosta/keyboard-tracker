const { GlobalKeyboardListener } = require("node-global-key-listener");

/**
 * Keyboard tracking class that monitors key presses and combinations
 */
class KeyboardTracker {
  /**
   * @param {DatabaseManager} databaseManager - Database manager instance
   */
  constructor(databaseManager) {
    /** @type {DatabaseManager} */
    this.databaseManager = databaseManager;

    /** @type {GlobalKeyboardListener|null} */
    this.keyboardListener = null;

    /** @type {Set<string>} */
    this.currentKeys = new Set();

    /** @type {number} */
    this.currentLayer = 0;

    /** @type {boolean} */
    this.isTracking = false;
  }

  /**
   * Start tracking keyboard events
   */
  startTracking() {
    if (this.isTracking) {
      return;
    }

    try {
      this.keyboardListener = new GlobalKeyboardListener();

      this.keyboardListener.addListener((e, down) => {
        const event = {
          name: e.name,
          state: e.state, // 'DOWN' or 'UP'
          rawKey: e.rawKey
        };

        if (event.state === 'DOWN') {
          this.handleKeyDown(event);
        } else if (event.state === 'UP') {
          this.handleKeyUp(event);
        }
      });
    } catch (error) {
      console.error('Failed to initialize keyboard listener:', error);
      console.error('This may require accessibility permissions on macOS.');
      throw error;
    }

    this.isTracking = true;
    console.log('Keyboard tracking started');
  }

  /**
   * Stop tracking keyboard events
   */
  stopTracking() {
    if (!this.isTracking || !this.keyboardListener) {
      return;
    }

    this.keyboardListener.kill();
    this.keyboardListener = null;
    this.currentKeys.clear();
    this.isTracking = false;
    console.log('Keyboard tracking stopped');
  }

  /**
   * Handle key down events
   * @param {Object} event - Key event object
   * @private
   */
  handleKeyDown(event) {
    const keyName = this.normalizeKeyName(event.name);
    this.currentKeys.add(keyName);

    // Detect layer changes (example: Function key combinations)
    this.detectLayerChange();

    // Record key combination if multiple keys are pressed
    if (this.currentKeys.size > 1) {
      this.recordKeyCombination();
    } else {
      // Record single key press
      this.recordSingleKey(keyName);
    }
  }

  /**
   * Handle key up events
   * @param {Object} event - Key event object
   * @private
   */
  handleKeyUp(event) {
    const keyName = this.normalizeKeyName(event.name);
    this.currentKeys.delete(keyName);
  }

  /**
   * Normalize key names for consistent tracking
   * @param {string} keyName - Raw key name from listener
   * @returns {string} Normalized key name
   * @private
   */
  normalizeKeyName(keyName) {
    const keyMap = {
      // Modifier keys
      'LEFT CTRL': 'Ctrl',
      'RIGHT CTRL': 'Ctrl',
      'CTRL': 'Ctrl',
      'LEFT ALT': 'Alt',
      'RIGHT ALT': 'Alt',
      'ALT': 'Alt',
      'LEFT SHIFT': 'Shift',
      'RIGHT SHIFT': 'Shift',
      'SHIFT': 'Shift',
      'LEFT META': 'Cmd',
      'RIGHT META': 'Cmd',
      'META': 'Cmd',
      'CMD': 'Cmd',
      'COMMAND': 'Cmd',

      // Special keys
      'SPACE': 'Space',
      'TAB': 'Tab',
      'RETURN': 'Enter',
      'ENTER': 'Enter',
      'BACKSPACE': 'Backspace',
      'DELETE': 'Delete',
      'ESCAPE': 'Esc',
      'ESC': 'Esc',

      // Arrow keys
      'UP ARROW': 'ArrowUp',
      'DOWN ARROW': 'ArrowDown',
      'LEFT ARROW': 'ArrowLeft',
      'RIGHT ARROW': 'ArrowRight',
      'ARROW UP': 'ArrowUp',
      'ARROW DOWN': 'ArrowDown',
      'ARROW LEFT': 'ArrowLeft',
      'ARROW RIGHT': 'ArrowRight',

      // Function keys
      'F1': 'F1', 'F2': 'F2', 'F3': 'F3', 'F4': 'F4',
      'F5': 'F5', 'F6': 'F6', 'F7': 'F7', 'F8': 'F8',
      'F9': 'F9', 'F10': 'F10', 'F11': 'F11', 'F12': 'F12'
    };

    const normalized = keyMap[keyName.toUpperCase()];
    return normalized || keyName;
  }

  /**
   * Detect layer changes based on key combinations
   * @private
   */
  detectLayerChange() {
    // Example logic for detecting layers (customize based on your keyboard)
    const hasFunction = this.currentKeys.has('Fn');
    const hasShift = this.currentKeys.has('Shift');

    let newLayer = 0;
    if (hasFunction && hasShift) {
      newLayer = 3;
    } else if (hasFunction) {
      newLayer = 2;
    } else if (hasShift) {
      newLayer = 1;
    }

    if (newLayer !== this.currentLayer) {
      this.currentLayer = newLayer;
      this.recordLayerChange(newLayer);
    }
  }

  /**
   * Record a key combination
   * @private
   */
  recordKeyCombination() {
    const combination = Array.from(this.currentKeys).sort().join('+');
    const timestamp = new Date().toISOString();

    this.databaseManager.recordKeyCombination({
      combination,
      timestamp,
      layer: this.currentLayer,
      count: 1
    });
  }

  /**
   * Record a single key press
   * @param {string} keyName - Name of the key pressed
   * @private
   */
  recordSingleKey(keyName) {
    const timestamp = new Date().toISOString();

    this.databaseManager.recordSingleKey({
      key: keyName,
      timestamp,
      layer: this.currentLayer
    });
  }

  /**
   * Record a layer change
   * @param {number} layer - New layer number
   * @private
   */
  recordLayerChange(layer) {
    const timestamp = new Date().toISOString();

    this.databaseManager.recordLayerChange({
      layer,
      timestamp
    });
  }

  /**
   * Get current keyboard layer
   * @returns {number} Current layer number
   */
  getCurrentLayer() {
    return this.currentLayer;
  }

  /**
   * Check if tracking is active
   * @returns {boolean} True if tracking is active
   */
  isActive() {
    return this.isTracking;
  }
}

module.exports = { KeyboardTracker };
