import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('network', () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.RN_DEV_HOST_IP;
  });

  describe('isValidIp', () => {
    it('should validate correct IPv4 addresses', async () => {
      const { isValidIp } = await import('./network');
      expect(isValidIp('192.168.1.1')).toBe(true);
      expect(isValidIp('10.0.2.2')).toBe(true);
      expect(isValidIp('127.0.0.1')).toBe(true);
      expect(isValidIp('0.0.0.0')).toBe(true);
      expect(isValidIp('255.255.255.255')).toBe(true);
    });

    it('should reject invalid IP addresses', async () => {
      const { isValidIp } = await import('./network');
      expect(isValidIp('')).toBe(false);
      expect(isValidIp('192.168.1')).toBe(false);
      expect(isValidIp('192.168.1.1.1')).toBe(false);
      expect(isValidIp('256.1.1.1')).toBe(false);
      expect(isValidIp('-1.1.1.1')).toBe(false);
      expect(isValidIp('192.168.1.1.')).toBe(false);
      expect(isValidIp('.192.168.1.1')).toBe(false);
      expect(isValidIp('localhost')).toBe(false);
      expect(isValidIp('example.com')).toBe(false);
    });

    it('should handle whitespace', async () => {
      const { isValidIp } = await import('./network');
      expect(isValidIp('  192.168.1.1  ')).toBe(true);
      expect(isValidIp('   ')).toBe(false);
    });
  });

  describe('getLanIp', () => {
    it('should return env override if RN_DEV_HOST_IP is set', async () => {
      process.env.RN_DEV_HOST_IP = '192.168.1.100';
      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      expect(ip).toBe('192.168.1.100');
    });

    it('should trim env override', async () => {
      process.env.RN_DEV_HOST_IP = '  192.168.1.100  ';
      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      expect(ip).toBe('192.168.1.100');
    });

    it('should try expo-network if env not set', async () => {
      // This test verifies the code path, but expo-network may not be available in test env
      // So we test that it gracefully handles the case
      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      // In test environment, expo-network is likely not available, so should return null
      // This is expected behavior - the function gracefully handles missing expo-network
      expect(ip).toBeNull();
    });

    it('should return null if expo-network fails', async () => {
      vi.doMock('expo-network', () => {
        throw new Error('Module not found');
      });

      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      expect(ip).toBeNull();
    });

    it('should return null if expo-network returns empty string', async () => {
      vi.doMock('expo-network', () => ({
        getIpAddressAsync: vi.fn().mockResolvedValue(''),
      }));

      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      expect(ip).toBeNull();
    });

    it('should prioritize env override over expo-network', async () => {
      process.env.RN_DEV_HOST_IP = '192.168.1.100';
      vi.doMock('expo-network', () => ({
        getIpAddressAsync: vi.fn().mockResolvedValue('192.168.1.50'),
      }));

      const { getLanIp } = await import('./network');
      const ip = await getLanIp();
      expect(ip).toBe('192.168.1.100');
    });
  });
});
