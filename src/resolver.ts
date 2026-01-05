/**
 * URL candidate resolution and connectivity checking.
 */

import type { CandidateUrl, GetDevApiUrlOptions } from './types';
import { getPlatform, isAndroidEmulator, isIOSSimulator } from './platform';
import { getLanIp, isValidIp } from './network';

/**
 * Checks if a URL is reachable by pinging the health endpoint.
 * Returns true if the endpoint responds with 2xx or 3xx status.
 */
async function checkConnectivity(
  baseUrl: string,
  healthPath: string,
  timeoutMs: number,
  log?: boolean
): Promise<boolean> {
  const url = `${baseUrl}${healthPath}`;
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    // Try HEAD first, fallback to GET
    let response: Response | null = null;
    
    try {
      response = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
      });
    } catch (headError) {
      // HEAD might not be supported, try GET
      clearTimeout(timeoutId);
      const getController = new AbortController();
      const getTimeoutId = setTimeout(() => getController.abort(), timeoutMs);
      
      try {
        response = await fetch(url, {
          method: 'GET',
          signal: getController.signal,
        });
      } finally {
        clearTimeout(getTimeoutId);
      }
    } finally {
      clearTimeout(timeoutId);
    }

    if (response && response.status >= 200 && response.status < 400) {
      if (log) {
        console.log(`[rn-dev-url] ✓ Reachable: ${url}`);
      }
      return true;
    }

    return false;
  } catch (error) {
    if (log && error instanceof Error && error.name !== 'AbortError') {
      console.log(`[rn-dev-url] ✗ Unreachable: ${url} (${error.message})`);
    }
    return false;
  }
}

/**
 * Generates candidate URLs based on platform and options.
 */
async function generateCandidates(
  port: number,
  options: GetDevApiUrlOptions
): Promise<CandidateUrl[]> {
  const candidates: CandidateUrl[] = [];
  const platform = getPlatform();
  const preferLan = options.preferLan === true;

  // Get LAN IP if needed
  let lanIp: string | null = null;
  if (preferLan || !isAndroidEmulator() || !isIOSSimulator()) {
    lanIp = await getLanIp();
  }

  // Build candidate list based on preferLan flag
  if (preferLan && lanIp && isValidIp(lanIp)) {
    candidates.push({
      url: `http://${lanIp}:${port}`,
      source: 'lan-device',
    });
  }

  // Android emulator candidate
  // Try if platform is android, or if we detect emulator, or if platform is unknown (dev mode fallback)
  if (platform === 'android' || isAndroidEmulator() || platform === 'unknown') {
    candidates.push({
      url: `http://10.0.2.2:${port}`,
      source: 'android-emulator',
    });
  }

  // iOS simulator candidate
  // Try if platform is ios, or if we detect simulator, or if platform is unknown (dev mode fallback)
  if (platform === 'ios' || isIOSSimulator() || platform === 'unknown') {
    candidates.push({
      url: `http://127.0.0.1:${port}`,
      source: 'ios-simulator',
    });
  }

  // LAN candidate (if not already added and valid)
  if (!preferLan && lanIp && isValidIp(lanIp)) {
    candidates.push({
      url: `http://${lanIp}:${port}`,
      source: 'lan-device',
    });
  }

  return candidates;
}

/**
 * Resolves the best candidate URL by testing connectivity.
 * Returns the first reachable candidate, or null if none are reachable.
 */
export async function resolveCandidate(
  port: number,
  options: GetDevApiUrlOptions
): Promise<CandidateUrl | null> {
  const candidates = await generateCandidates(port, options);
  const healthPath = options.healthPath;
  const timeoutMs = options.timeoutMs ?? 2500;
  const log = options.log === true;

  if (candidates.length === 0) {
    if (log) {
      console.log('[rn-dev-url] No candidates generated');
    }
    return null;
  }

  if (!healthPath) {
    // No health check - return first candidate
    if (log) {
      console.log(`[rn-dev-url] No healthPath provided - using first candidate: ${candidates[0].url}`);
    }
    return candidates[0];
  }

  // Test each candidate in order
  for (const candidate of candidates) {
    const isReachable = await checkConnectivity(
      candidate.url,
      healthPath,
      timeoutMs,
      log
    );

    if (isReachable) {
      return candidate;
    }
  }

  // None were reachable
  if (log) {
    console.log('[rn-dev-url] No reachable local backend detected');
  }
  return null;
}

