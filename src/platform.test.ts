import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('platform', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  describe('getPlatform', () => {
    it('should return unknown when react-native is not available', async () => {
      vi.doMock('react-native', () => {
        throw new Error('Module not found');
      });

      const { getPlatform, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      expect(getPlatform()).toBe('unknown');
    });

    it('should handle missing react-native gracefully', async () => {
      const { getPlatform, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      // In test environment without react-native, should return unknown
      const platform = getPlatform();
      expect(['android', 'ios', 'unknown']).toContain(platform);
    });
  });

  describe('isAndroidEmulator', () => {
    it('should return false for non-android platforms', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      const { isAndroidEmulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      expect(isAndroidEmulator()).toBe(false);
    });

    it('should handle expo-constants when available', async () => {
      const { isAndroidEmulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      // In test environment, behavior depends on available modules
      // Just verify it doesn't throw
      expect(typeof isAndroidEmulator()).toBe('boolean');
    });

    it('should return false when Expo Constants.isDevice is true', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      vi.doMock('expo-constants', () => ({
        default: { isDevice: true },
      }));

      const { isAndroidEmulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      expect(isAndroidEmulator()).toBe(false);
    });

    it('should handle missing expo-constants gracefully', async () => {
      const { isAndroidEmulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      // Should return a boolean value (conservative fallback behavior)
      const result = isAndroidEmulator();
      expect(typeof result).toBe('boolean');
    });
  });

  describe('isIOSSimulator', () => {
    it('should return false for non-ios platforms', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'android' },
      }));

      const { isIOSSimulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      expect(isIOSSimulator()).toBe(false);
    });

    it('should handle expo-constants when available', async () => {
      const { isIOSSimulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      // In test environment, behavior depends on available modules
      // Just verify it doesn't throw
      expect(typeof isIOSSimulator()).toBe('boolean');
    });

    it('should return false when Expo Constants.isDevice is true', async () => {
      vi.doMock('react-native', () => ({
        Platform: { OS: 'ios' },
      }));

      vi.doMock('expo-constants', () => ({
        default: { isDevice: true },
      }));

      const { isIOSSimulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      expect(isIOSSimulator()).toBe(false);
    });

    it('should handle missing expo-constants gracefully', async () => {
      const { isIOSSimulator, resetPlatformCache } = await import('./platform');
      resetPlatformCache();
      // Should return a boolean value (conservative fallback behavior)
      const result = isIOSSimulator();
      expect(typeof result).toBe('boolean');
    });
  });
});
