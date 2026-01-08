/**
 * Network utilities for LAN IP detection.
 * Best-effort only - supports env override and optional expo-network.
 */

/**
 * Attempts to get the LAN IP address.
 * Priority:
 * 1. RN_DEV_HOST_IP environment variable (explicit override)
 * 2. Optional expo-network package (if available)
 * 3. Returns null if neither available
 */
export async function getLanIp(): Promise<string | null> {
  // Check for explicit env override first
  if (typeof process !== 'undefined' && process.env?.RN_DEV_HOST_IP) {
    const envIp = process.env.RN_DEV_HOST_IP.trim();
    if (envIp) {
      return envIp;
    }
  }

  // Try optional expo-network import
  try {
    // Dynamic import to avoid hard dependency
    const { getIpAddressAsync } = require('expo-network');
    const ip = await getIpAddressAsync();
    if (ip && typeof ip === 'string' && ip.trim()) {
      return ip.trim();
    }
  } catch {
    // expo-network not available or failed - this is expected and fine
  }

  return null;
}

/**
 * Validates if a string looks like a valid IP address.
 * Simple validation - checks for IPv4 format.
 */
export function isValidIp(ip: string): boolean {
  if (!ip || typeof ip !== 'string') {
    return false;
  }

  const trimmed = ip.trim();
  if (!trimmed) {
    return false;
  }

  // Basic IPv4 validation
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Regex.test(trimmed)) {
    return false;
  }

  // Check each octet is 0-255
  const parts = trimmed.split('.');
  if (parts.length !== 4) {
    return false;
  }

  return parts.every((part) => {
    const num = parseInt(part, 10);
    return !isNaN(num) && num >= 0 && num <= 255;
  });
}



