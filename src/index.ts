/**
 * rn-dev-url
 * Automatically resolves the correct API base URL for React Native / Expo apps in development.
 */

import type { GetDevApiUrlOptions, GetDevApiUrlResult } from './types';
import { resolveCandidate } from './resolver';

// Declare __DEV__ global for TypeScript
declare const __DEV__: boolean | undefined;

/**
 * Determines if we're in development mode.
 * Checks __DEV__ global (React Native) or NODE_ENV.
 */
function isDevMode(): boolean {
  // React Native's __DEV__ global
  if (typeof __DEV__ !== 'undefined') {
    return __DEV__ === true;
  }

  // Fallback to NODE_ENV
  if (typeof process !== 'undefined' && process.env?.NODE_ENV) {
    return process.env.NODE_ENV !== 'production';
  }

  // Default to dev mode for safety (better to try dev URLs than fail)
  return true;
}

/**
 * Gets the appropriate API base URL for the current environment.
 * 
 * PRODUCTION MODE:
 * - Smart detection is DISABLED
 * - LAN IP evaluation is DISABLED
 * - prodUrl is REQUIRED (throws if missing)
 * 
 * DEV MODE (default):
 * - Tries candidates in order: Android emulator -> iOS simulator -> LAN device
 * - If healthPath provided, tests connectivity
 * - Falls back to prodUrl if no local backend reachable
 * 
 * DEV MODE (remote API):
 * - Set forceProdUrlInDev=true to skip smart detection
 * - Immediately returns prodUrl (required)
 * 
 * @param port - The port number of your local backend
 * @param options - Configuration options
 * @returns Promise resolving to the API URL and its source
 * @throws Error in production if prodUrl is missing
 */
export async function getDevApiUrl(
  port: number,
  options: GetDevApiUrlOptions = {}
): Promise<GetDevApiUrlResult> {
  const isDev = isDevMode();
  const {
    prodUrl,
    forceProdUrlInDev = false,
    log = false,
  } = options;

  // PRODUCTION MODE - Hard guarantee: no smart detection
  if (!isDev) {
    if (!prodUrl) {
      throw new Error(
        'Production mode: prodUrl is required. Smart URL detection is disabled in production for safety.'
      );
    }

    if (log) {
      console.log(`[rn-dev-url] Production mode: using prodUrl: ${prodUrl}`);
    }

    return {
      url: prodUrl,
      source: 'prod',
    };
  }

  // DEV MODE - Remote API workflow
  if (forceProdUrlInDev) {
    if (!prodUrl) {
      throw new Error(
        'Dev mode with forceProdUrlInDev: prodUrl is required. Set forceProdUrlInDev=false to enable local detection, or provide prodUrl for remote dev API.'
      );
    }

    if (log) {
      console.log(
        `[rn-dev-url] Dev mode: forceProdUrlInDev enabled — using prodUrl and skipping local resolution: ${prodUrl}`
      );
    }

    return {
      url: prodUrl,
      source: 'prod',
    };
  }

  // DEV MODE - Default local dev workflow
  const candidate = await resolveCandidate(port, options);

  if (candidate) {
    return {
      url: candidate.url,
      source: candidate.source,
    };
  }

  // Fallback to prodUrl if provided
  if (prodUrl) {
    if (log) {
      console.log(
        '[rn-dev-url] No reachable local backend detected — falling back to prodUrl (remote dev API).'
      );
    }
    return {
      url: prodUrl,
      source: 'fallback',
    };
  }

  // No candidate and no prodUrl
  if (log) {
    console.warn(
      '[rn-dev-url] No reachable local backend and no prodUrl provided. Returning empty URL.'
    );
  }

  return {
    url: '',
    source: 'fallback',
  };
}
