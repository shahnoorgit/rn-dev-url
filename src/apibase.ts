/**
 * API Base URL configuration
 * Exports a function to get the API base URL, which resolves asynchronously.
 */

import { getDevApiUrl } from './index';
import type { GetDevApiUrlOptions } from './types';

// Configuration - adjust these values as needed
const DEFAULT_PORT = 3000;
const DEFAULT_OPTIONS: GetDevApiUrlOptions = {
  prodUrl: 'https://api.example.com', // Replace with your production URL
  healthPath: '/health', // Optional: remove if you don't have a health endpoint
  log: true, // Set to false to disable logs
};

// Cached result to avoid multiple calls
let cachedUrl: string | null = null;
let cachedPromise: Promise<string> | null = null;

/**
 * Gets the API base URL. Returns a cached value if already resolved.
 * 
 * @param port - Optional port number (defaults to 3000)
 * @param options - Optional configuration options
 * @returns Promise resolving to the API base URL string
 * 
 * @example
 * ```typescript
 * const url = await getApiBaseUrl();
 * const api = axios.create({ baseURL: url });
 * ```
 */
export async function getApiBaseUrl(
  port: number = DEFAULT_PORT,
  options: GetDevApiUrlOptions = {}
): Promise<string> {
  // If we have a cached URL, return it immediately
  if (cachedUrl !== null) {
    return cachedUrl;
  }

  // If there's already a pending request, return that promise
  if (cachedPromise !== null) {
    return cachedPromise;
  }

  // Merge options with defaults
  const mergedOptions: GetDevApiUrlOptions = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  // Create and cache the promise
  cachedPromise = getDevApiUrl(port, mergedOptions).then((result) => {
    cachedUrl = result.url;
    return result.url;
  });

  return cachedPromise;
}

/**
 * Resets the cached URL. Useful for testing or when you need to re-resolve.
 */
export function resetApiBaseUrlCache(): void {
  cachedUrl = null;
  cachedPromise = null;
}

/**
 * Alternative: Export a pre-configured instance that you can await when needed.
 * This is useful if you want to initialize it once at app startup.
 * 
 * @example
 * ```typescript
 * // At app startup
 * const apiBaseUrl = await initializeApiBaseUrl();
 * 
 * // Then use it throughout your app
 * export { apiBaseUrl };
 * ```
 */
export async function initializeApiBaseUrl(
  port: number = DEFAULT_PORT,
  options: GetDevApiUrlOptions = {}
): Promise<string> {
  const mergedOptions: GetDevApiUrlOptions = {
    ...DEFAULT_OPTIONS,
    ...options,
  };

  const result = await getDevApiUrl(port, mergedOptions);
  cachedUrl = result.url;
  return result.url;
}

