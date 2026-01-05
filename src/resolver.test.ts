import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock fetch globally
global.fetch = vi.fn();

describe('resolver', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    delete process.env.RN_DEV_HOST_IP;
  });

  describe('resolveCandidate', () => {
    it('should return first candidate when no healthPath provided', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await resolveCandidate(3000, {});

      expect(result).not.toBeNull();
      expect(result?.url).toBe('http://10.0.2.2:3000');
      expect(result?.source).toBe('android-emulator');
    });

    it('should test connectivity when healthPath provided', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockResolvedValue({
        status: 200,
        ok: true,
      });

      const result = await resolveCandidate(3000, {
        healthPath: '/health',
      });

      expect(result).not.toBeNull();
      // Should return first reachable candidate
      expect(result?.url).toMatch(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):3000$/);
      expect(['ios-simulator', 'android-emulator']).toContain(result?.source);
      expect(global.fetch).toHaveBeenCalled();
    });

    it('should try GET if HEAD fails', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      let callCount = 0;
      (global.fetch as any).mockImplementation((url: string, options: any) => {
        callCount++;
        if (callCount === 1 && options.method === 'HEAD') {
          return Promise.reject(new Error('HEAD not supported'));
        }
        return Promise.resolve({
          status: 200,
          ok: true,
        });
      });

      const result = await resolveCandidate(3000, {
        healthPath: '/health',
      });

      expect(result).not.toBeNull();
      expect(global.fetch).toHaveBeenCalledTimes(2);
      // First call should be HEAD
      expect(global.fetch).toHaveBeenNthCalledWith(
        1,
        expect.stringMatching(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):3000\/health$/),
        expect.objectContaining({ method: 'HEAD' })
      );
      // Second call should be GET
      expect(global.fetch).toHaveBeenNthCalledWith(
        2,
        expect.stringMatching(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):3000\/health$/),
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should return null when all candidates fail connectivity check', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const result = await resolveCandidate(3000, {
        healthPath: '/health',
        timeoutMs: 100,
      });

      expect(result).toBeNull();
    });

    it('should respect preferLan option', async () => {
      process.env.RN_DEV_HOST_IP = '192.168.1.100';
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const result = await resolveCandidate(3000, {
        preferLan: true,
      });

      expect(result).not.toBeNull();
      expect(result?.url).toBe('http://192.168.1.100:3000');
      expect(result?.source).toBe('lan-device');
    });

    it('should use custom timeout', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      const timeoutMs = 100; // Use shorter timeout for test
      (global.fetch as any).mockImplementation(
        (url: string, options: any) => {
          // Simulate timeout - delay longer than timeoutMs
          return new Promise((_, reject) => {
            setTimeout(() => {
              const abortError = new Error('Aborted');
              abortError.name = 'AbortError';
              reject(abortError);
            }, timeoutMs + 50);
          });
        }
      );

      const result = await resolveCandidate(3000, {
        healthPath: '/health',
        timeoutMs,
      });

      expect(result).toBeNull();
    }, 1000);

    it('should accept 3xx status codes as success', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { resolveCandidate } = await import('./resolver');
      const { resetPlatformCache } = await import('./platform');
      resetPlatformCache();

      (global.fetch as any).mockResolvedValue({
        status: 301,
        ok: true,
      });

      const result = await resolveCandidate(3000, {
        healthPath: '/health',
      });

      expect(result).not.toBeNull();
      expect(result?.url).toMatch(/^http:\/\/(127\.0\.0\.1|10\.0\.2\.2):3000$/);
    });
  });
});
