import { globalShortcut } from "electron";
import { showMainWindow } from "./window-manager.mjs";
import log from "electron-log";

let currentHotkey = "CommandOrControl+Alt+E";
let isRegistered = false;

/**
 * Register the global hotkey
 */
export function registerGlobalHotkey(hotkey = currentHotkey) {
  // Unregister existing hotkey first
  unregisterGlobalHotkey();

  try {
    const success = globalShortcut.register(hotkey, () => {
      log.info(`[HotkeyManager] Global hotkey triggered: ${hotkey}`);
      showMainWindow();
    });

    if (success) {
      currentHotkey = hotkey;
      isRegistered = true;
      log.info(`[HotkeyManager] Global hotkey registered: ${hotkey}`);
      return { success: true, hotkey };
    } else {
      log.error(`[HotkeyManager] Failed to register hotkey: ${hotkey}`);
      return { success: false, error: "Failed to register hotkey" };
    }
  } catch (error) {
    log.error(`[HotkeyManager] Error registering hotkey: ${error.message}`);
    return { success: false, error: error.message };
  }
}

/**
 * Unregister the current global hotkey
 */
export function unregisterGlobalHotkey() {
  if (isRegistered && currentHotkey) {
    try {
      globalShortcut.unregister(currentHotkey);
      isRegistered = false;
      log.info(`[HotkeyManager] Global hotkey unregistered: ${currentHotkey}`);
    } catch (error) {
      log.error(`[HotkeyManager] Error unregistering hotkey: ${error.message}`);
    }
  }
}

/**
 * Unregister all global hotkeys (call on app quit)
 */
export function unregisterAllHotkeys() {
  globalShortcut.unregisterAll();
  isRegistered = false;
  log.info("[HotkeyManager] All global hotkeys unregistered");
}

/**
 * Get current hotkey
 */
export function getCurrentHotkey() {
  return currentHotkey;
}

/**
 * Check if hotkey is registered
 */
export function isHotkeyRegistered() {
  return isRegistered;
}

/**
 * Update hotkey (unregister old, register new)
 */
export function updateHotkey(newHotkey) {
  if (!newHotkey || newHotkey === currentHotkey) {
    return { success: true, hotkey: currentHotkey };
  }

  return registerGlobalHotkey(newHotkey);
}
