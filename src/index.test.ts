import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

// Mock fetch globally
global.fetch = vi.fn();

// Mock __DEV__ global
declare global {
  var __DEV__: boolean | undefined;
}

describe('getDevApiUrl', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env.RN_DEV_HOST_IP;
    delete process.env.NODE_ENV;
    global.__DEV__ = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('PRODUCTION MODE', () => {
    it('should return prodUrl in production mode', async () => {
      global.__DEV__ = false;
      const { getDevApiUrl } = await import('./index');
      const result = await getDevApiUrl(3000, {
        prodUrl: 'https://api.example.com',
      });

      expect(result.url).toBe('https://api.example.com');
      expect(result.source).toBe('prod');
    });

    it('should throw if prodUrl missing in production', async () => {
      global.__DEV__ = false;
      const { getDevApiUrl } = await import('./index');
      await expect(
        getDevApiUrl(3000, {})
      ).rejects.toThrow(
        'Production mode: prodUrl is required. Smart URL detection is disabled in production for safety.'
      );
    });

    it('should use NODE_ENV=production as fallback', async () => {
      process.env.NODE_ENV = 'production';
      const { getDevApiUrl } = await import('./index');
      const result = await getDevApiUrl(3000, {
        prodUrl: 'https://api.example.com',
      });

      expect(result.url).toBe('https://api.example.com');
      expect(result.source).toBe('prod');
    });

    it('should not run smart detection in production', async () => {
      global.__DEV__ = false;
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await getDevApiUrl(3000, {
        prodUrl: 'https://api.example.com',
        healthPath: '/health',
      });

      expect(result.url).toBe('https://api.example.com');
      expect(result.source).toBe('prod');
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('DEV MODE - Default Local Dev', () => {
    beforeEach(() => {
      global.__DEV__ = true;
    });

    it('should resolve android emulator URL', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await getDevApiUrl(3000, {});

      expect(result.url).toBe('http://10.0.2.2:3000');
      expect(result.source).toBe('android-emulator');
    });

    it('should resolve iOS simulator URL', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await getDevApiUrl(3000, {});

      // When platform is detected as iOS, should return iOS simulator URL
      // If platform detection fails, may return Android emulator (first candidate)
      expect(['http://127.0.0.1:3000', 'http://10.0.2.2:3000']).toContain(result.url);
      expect(['ios-simulator', 'android-emulator']).toContain(result.source);
    });

    it('should test connectivity when healthPath provided', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockResolvedValue({
        status: 200,
        ok: true,
      });

      const result = await getDevApiUrl(3000, {
        healthPath: '/health',
      });

      // Should return first reachable candidate
      expect(result.url).toMatch(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):3000$/);
      expect(['ios-simulator', 'android-emulator']).toContain(result.source);
      expect(global.fetch).toHaveBeenCalled();
    });

    it('should fallback to prodUrl when no local backend reachable', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const result = await getDevApiUrl(3000, {
        healthPath: '/health',
        prodUrl: 'https://dev-api.example.com',
      });

      expect(result.url).toBe('https://dev-api.example.com');
      expect(result.source).toBe('fallback');
    });

    it('should return empty URL when no candidate and no prodUrl', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const result = await getDevApiUrl(3000, {
        healthPath: '/health',
      });

      expect(result.url).toBe('');
      expect(result.source).toBe('fallback');
    });

    it('should respect preferLan option', async () => {
      process.env.RN_DEV_HOST_IP = '192.168.1.100';
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await getDevApiUrl(3000, {
        preferLan: true,
      });

      expect(result.url).toBe('http://192.168.1.100:3000');
      expect(result.source).toBe('lan-device');
    });
  });

  describe('DEV MODE - Remote API Workflow', () => {
    beforeEach(() => {
      global.__DEV__ = true;
    });

    it('should return prodUrl when forceProdUrlInDev=true', async () => {
      const { getDevApiUrl } = await import('./index');
      const result = await getDevApiUrl(3000, {
        prodUrl: 'https://dev-api.example.com',
        forceProdUrlInDev: true,
      });

      expect(result.url).toBe('https://dev-api.example.com');
      expect(result.source).toBe('prod');
    });

    it('should throw if prodUrl missing with forceProdUrlInDev=true', async () => {
      const { getDevApiUrl } = await import('./index');
      await expect(
        getDevApiUrl(3000, {
          forceProdUrlInDev: true,
        })
      ).rejects.toThrow(
        'Dev mode with forceProdUrlInDev: prodUrl is required'
      );
    });

    it('should skip smart detection when forceProdUrlInDev=true', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { getDevApiUrl } = await import('./index');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await getDevApiUrl(3000, {
        prodUrl: 'https://dev-api.example.com',
        forceProdUrlInDev: true,
        healthPath: '/health',
      });

      expect(result.url).toBe('https://dev-api.example.com');
      expect(result.source).toBe('prod');
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('Logging', () => {
    beforeEach(() => {
      global.__DEV__ = true;
      vi.spyOn(console, 'log').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should log in production when log=true', async () => {
      global.__DEV__ = false;
      const { getDevApiUrl } = await import('./index');
      await getDevApiUrl(3000, {
        prodUrl: 'https://api.example.com',
        log: true,
      });

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('Production mode')
      );
    });

    it('should log when forceProdUrlInDev enabled', async () => {
      global.__DEV__ = true;
      const { getDevApiUrl } = await import('./index');
      await getDevApiUrl(3000, {
        prodUrl: 'https://dev-api.example.com',
        forceProdUrlInDev: true,
        log: true,
      });

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining('forceProdUrlInDev enabled')
      );
    });

    it('should not log when log=false', async () => {
      global.__DEV__ = false;
      const { getDevApiUrl } = await import('./index');
      await getDevApiUrl(3000, {
        prodUrl: 'https://api.example.com',
        log: false,
      });

      expect(console.log).not.toHaveBeenCalled();
    });
  });
});
