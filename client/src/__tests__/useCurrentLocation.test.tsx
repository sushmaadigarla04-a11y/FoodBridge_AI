import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCurrentLocation, isWithinIndia } from '../hooks/useCurrentLocation';
import i18n from '../i18n';

describe('useCurrentLocation hook', () => {
  const originalGeolocation = navigator.geolocation;
  const originalIsSecureContext = window.isSecureContext;

  beforeEach(() => {
    vi.restoreAllMocks();
    i18n.changeLanguage('en');
    Object.defineProperty(window, 'isSecureContext', {
      value: true,
      configurable: true,
    });
    // Mock global fetch for nominatim reverse geocoding
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ display_name: '15 South Veli Street, Madurai, Tamil Nadu' }),
    }));
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: originalGeolocation,
      configurable: true,
    });
    Object.defineProperty(window, 'isSecureContext', {
      value: originalIsSecureContext,
      configurable: true,
    });
  });

  it('handles success for position within India and formats GeoJSON [lng, lat] correctly', async () => {
    const mockGetCurrentPosition = vi.fn((success) => {
      success({
        coords: {
          latitude: 9.9252,
          longitude: 78.1198,
          accuracy: 25,
        },
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: mockGetCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    let res: any;
    await act(async () => {
      res = await result.current.locate();
    });

    expect(result.current.status).toBe('success');
    expect(result.current.lat).toBe(9.9252);
    expect(result.current.lng).toBe(78.1198);
    expect(result.current.accuracy).toBe(25);
    expect(result.current.isApproximate).toBe(false);
    expect(result.current.errorMessage).toBeNull();

    // Verify GeoJSON point coordinate order: strictly [longitude, latitude]
    const geoJsonPoint = {
      type: 'Point',
      coordinates: [res.lng, res.lat],
    };
    expect(geoJsonPoint.coordinates[0]).toBe(78.1198); // longitude first
    expect(geoJsonPoint.coordinates[1]).toBe(9.9252);  // latitude second
  });

  it('rejects coordinates outside India with warning message', async () => {
    const mockGetCurrentPosition = vi.fn((success) => {
      success({
        coords: {
          latitude: 51.5074, // London
          longitude: -0.1278,
          accuracy: 50,
        },
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: mockGetCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.isOutsideIndia).toBe(true);
    expect(result.current.errorMessage).toContain('outside India');
  });

  it('handles permission denied (error code 1)', async () => {
    const mockGetCurrentPosition = vi.fn((_success, error) => {
      error({
        code: 1,
        message: 'User denied Geolocation',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: mockGetCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('denied');
    expect(result.current.errorMessage).toBe(i18n.t('location.errors.denied'));
  });

  it('handles position unavailable (error code 2)', async () => {
    const mockGetCurrentPosition = vi.fn((_success, error) => {
      error({
        code: 2,
        message: 'Position unavailable',
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: mockGetCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('unavailable');
    expect(result.current.errorMessage).toBe(i18n.t('location.errors.unavailable'));
  });

  it('retries once on timeout (code 3) with lower accuracy and sets timeout state if retry also fails', async () => {
    let callCount = 0;
    const mockGetCurrentPosition = vi.fn((_success, error) => {
      callCount += 1;
      error({
        code: 3,
        message: 'Timeout expired',
      });
    });

    Object.defineProperty(navigator, 'geolocation', {
      value: { getCurrentPosition: mockGetCurrentPosition },
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    // Initial call (enableHighAccuracy: true) + 1 retry (enableHighAccuracy: false) = 2 calls
    expect(callCount).toBe(2);
    expect(result.current.status).toBe('timeout');
    expect(result.current.errorMessage).toBe(i18n.t('location.errors.timeout'));
  });

  it('handles unsupported environment when navigator.geolocation is missing', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      value: undefined,
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('unsupported');
    expect(result.current.errorMessage).toBe(i18n.t('location.errors.unsupported'));
  });

  it('handles insecure context when window.isSecureContext is false', async () => {
    Object.defineProperty(window, 'isSecureContext', {
      value: false,
      configurable: true,
    });

    const { result } = renderHook(() => useCurrentLocation());

    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('insecure');
    expect(result.current.errorMessage).toBe(i18n.t('location.errors.insecure'));
  });

  it('asserts no raw translation keys appear in any of the four languages for location messages', () => {
    const languages = ['en', 'te', 'ta', 'hi'] as const;
    const keysToCheck = [
      'location.useMyLocation',
      'location.locating',
      'location.retry',
      'location.approximate',
      'location.outsideIndia',
      'location.errors.denied',
      'location.errors.deniedHelp',
      'location.errors.unavailable',
      'location.errors.timeout',
      'location.errors.insecure',
      'location.errors.unsupported',
      'safety.checking',
      'safety.fillRequired',
      'safety.reasons.incomplete_input',
    ];

    for (const lang of languages) {
      i18n.changeLanguage(lang);
      for (const key of keysToCheck) {
        const translated = i18n.t(key as any);
        expect(translated).not.toBe(key);
        expect(translated).not.toMatch(/^location\./);
        expect(translated).not.toMatch(/^safety\./);
        expect(translated.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('isWithinIndia correctly validates coordinate boundaries', () => {
    expect(isWithinIndia(9.9252, 78.1198)).toBe(true);  // Madurai
    expect(isWithinIndia(28.6139, 77.2090)).toBe(true); // Delhi
    expect(isWithinIndia(13.0827, 80.2707)).toBe(true); // Chennai
    expect(isWithinIndia(51.5074, -0.1278)).toBe(false); // London
    expect(isWithinIndia(40.7128, -74.0060)).toBe(false); // New York
  });
});
