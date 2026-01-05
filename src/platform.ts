/**
 * Platform detection utilities.
 * Detects if running on Android emulator, iOS simulator, or physical device.
 */

let cachedPlatform: 'android' | 'ios' | 'unknown' | null = null;
let cachedIsEmulator: boolean | null = null;
let cachedIsSimulator: boolean | null = null;

/**
 * Detects the current platform.
 * Uses React Native's Platform API if available, otherwise returns 'unknown'.
 */
export function getPlatform(): 'android' | 'ios' | 'unknown' {
  if (cachedPlatform !== null) {
    return cachedPlatform;
  }

  try {
    // Dynamic import to avoid requiring react-native at build time
    const { Platform } = require('react-native');
    cachedPlatform = Platform.OS === 'android' ? 'android' : Platform.OS === 'ios' ? 'ios' : 'unknown';
  } catch {
    cachedPlatform = 'unknown';
  }

  return cachedPlatform;
}

/**
 * Detects if running on Android emulator.
 * Uses best-effort detection via React Native constants.
 */
export function isAndroidEmulator(): boolean {
  if (cachedIsEmulator !== null) {
    return cachedIsEmulator;
  }

  try {
    const { Platform } = require('react-native');
    const platform = Platform.OS;
    
    if (platform !== 'android') {
      cachedIsEmulator = false;
      return false;
    }

    // Check if we can access Constants (Expo) or DeviceInfo
    try {
      const Constants = require('expo-constants');
      // Expo provides isDevice flag
      if (Constants.isDevice !== undefined) {
        cachedIsEmulator = !Constants.isDevice;
        return cachedIsEmulator;
      }
    } catch {
      // Not using Expo, try other methods
    }

    // Fallback: assume emulator if we can't detect device
    // This is conservative - better to try emulator URL than fail
    cachedIsEmulator = true;
    return true;
  } catch {
    // If React Native is not available, assume not emulator
    cachedIsEmulator = false;
    return false;
  }
}

/**
 * Detects if running on iOS simulator.
 * Uses best-effort detection via React Native constants.
 */
export function isIOSSimulator(): boolean {
  if (cachedIsSimulator !== null) {
    return cachedIsSimulator;
  }

  try {
    const { Platform } = require('react-native');
    const platform = Platform.OS;
    
    if (platform !== 'ios') {
      cachedIsSimulator = false;
      return false;
    }

    // Check if we can access Constants (Expo)
    try {
      const Constants = require('expo-constants');
      // Expo provides isDevice flag
      if (Constants.isDevice !== undefined) {
        cachedIsSimulator = !Constants.isDevice;
        return cachedIsSimulator;
      }
    } catch {
      // Not using Expo
    }

    // Fallback: assume simulator if we can't detect device
    // This is conservative - better to try simulator URL than fail
    cachedIsSimulator = true;
    return true;
  } catch {
    // If React Native is not available, assume not simulator
    cachedIsSimulator = false;
    return false;
  }
}

/**
 * Resets cached platform detection values.
 * Useful for testing.
 */
export function resetPlatformCache(): void {
  cachedPlatform = null;
  cachedIsEmulator = null;
  cachedIsSimulator = null;
}

