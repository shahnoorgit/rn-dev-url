export type UrlSource = 'prod' | 'android-emulator' | 'ios-simulator' | 'lan-device' | 'fallback';

export interface GetDevApiUrlOptions {
  /** Required in production, optional in dev. The production/remote API URL. */
  prodUrl?: string;
  /** Optional path to test connectivity (e.g., '/health'). If provided, will ping each candidate. */
  healthPath?: string;
  /** If true, try LAN IP before simulator defaults. Default: false. */
  preferLan?: boolean;
  /** If true, skip smart detection in dev and immediately use prodUrl. */
  forceProdUrlInDev?: boolean;
  /** Enable developer logs. Default: false. */
  log?: boolean;
  /** Connectivity timeout in milliseconds. Default: 2500. */
  timeoutMs?: number;
}

export interface GetDevApiUrlResult {
  /** The resolved API base URL. */
  url: string;
  /** The source of the resolved URL. */
  source: UrlSource;
}

export interface CandidateUrl {
  url: string;
  source: UrlSource;
}

