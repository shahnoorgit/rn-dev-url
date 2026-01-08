/**
 * EXAMPLE: How to create apibase.ts in your project
 * 
 * Copy this file to your project and customize it.
 * 
 * This file shows the correct way to use rn-dev-url without top-level await.
 */

import { getDevApiUrl } from 'rn-dev-url';

// ============================================
// SOLUTION 1: Function-based (Recommended)
// ============================================

let cachedUrl: string | null = null;

export async function getApiBaseUrl(): Promise<string> {
  // Return cached URL if already resolved
  if (cachedUrl) {
    return cachedUrl;
  }

  // Resolve the URL
  const result = await getDevApiUrl(3000, {
    prodUrl: 'https://api.example.com', // Replace with your production URL
    healthPath: '/health', // Optional: remove if you don't have a health endpoint
    log: true, // Set to false to disable logs
  });

  // Cache and return
  cachedUrl = result.url;
  return result.url;
}

// ============================================
// SOLUTION 2: Promise-based (Alternative)
// ============================================

export const apiBaseUrlPromise = getDevApiUrl(3000, {
  prodUrl: 'https://api.example.com',
  healthPath: '/health',
}).then(result => result.url);

// Usage: const url = await apiBaseUrlPromise;

// ============================================
// SOLUTION 3: Initialize at startup
// ============================================

export async function initializeApiBaseUrl(): Promise<string> {
  const result = await getDevApiUrl(3000, {
    prodUrl: 'https://api.example.com',
    healthPath: '/health',
  });
  return result.url;
}

// Usage in App.tsx:
// const apiBaseUrl = await initializeApiBaseUrl();
// export { apiBaseUrl };

