import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

export type LocationStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'denied'
  | 'unavailable'
  | 'timeout'
  | 'insecure'
  | 'unsupported';

export interface LocationResult {
  lat: number;
  lng: number;
  accuracy: number;
  address?: string;
  isApproximate?: boolean;
  isOutsideIndia?: boolean;
}

export function isWithinIndia(lat: number, lng: number): boolean {
  // Approximate India geographic bounds: Latitude 6.5N - 37.5N, Longitude 68.0E - 97.5E
  return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const cacheKey = `fb_nominatim_${lat.toFixed(4)}_${lng.toFixed(4)}`;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) return cached;
    }
  } catch {
    // sessionStorage might be restricted in some sandboxes
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&countrycodes=in`;
    const res = await fetch(url, {
      headers: {
        'Accept-Language': 'en',
      },
    });
    if (!res.ok) return '';
    const data = await res.json();
    const address = data.display_name || '';
    if (address && typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(cacheKey, address);
      } catch {
        // ignore
      }
    }
    return address;
  } catch (err) {
    console.warn('[Geolocation] Reverse geocoding failed:', err);
    return '';
  }
}

export interface UseCurrentLocationReturn {
  status: LocationStatus;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  address: string | null;
  errorMessage: string | null;
  isApproximate: boolean;
  isOutsideIndia: boolean;
  locate: () => Promise<LocationResult | null>;
  retry: () => Promise<LocationResult | null>;
  clearError: () => void;
}

export function useCurrentLocation(): UseCurrentLocationReturn {
  const { t } = useTranslation();

  const [status, setStatus] = useState<LocationStatus>('idle');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isApproximate, setIsApproximate] = useState(false);
  const [isOutsideIndia, setIsOutsideIndia] = useState(false);

  const clearError = useCallback(() => {
    setErrorMessage(null);
    setStatus((prev) => (prev === 'loading' ? prev : 'idle'));
  }, []);

  const locate = useCallback(async (): Promise<LocationResult | null> => {
    // Step 1: Diagnostics and Logging
    console.log('[useCurrentLocation] Click handler fired');
    const geoExists = typeof navigator !== 'undefined' && !!navigator.geolocation;
    console.log('[useCurrentLocation] navigator.geolocation exists:', geoExists);
    const isSecure = typeof window !== 'undefined' ? window.isSecureContext : true;
    console.log('[useCurrentLocation] window.isSecureContext:', isSecure);

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((p) => {
          console.log('[useCurrentLocation] permission state from navigator.permissions.query:', p.state);
        })
        .catch((err) => {
          console.log('[useCurrentLocation] permissions query error:', err);
        });
    }

    // Step 2: Pre-check environment
    if (!isSecure) {
      setStatus('insecure');
      setErrorMessage(t('location.errors.insecure'));
      return null;
    }

    if (!geoExists) {
      setStatus('unsupported');
      setErrorMessage(t('location.errors.unsupported'));
      return null;
    }

    setStatus('loading');
    setErrorMessage(null);
    setIsOutsideIndia(false);

    const executePositionRequest = (
      highAccuracy: boolean,
      timeoutMs: number
    ): Promise<GeolocationPosition> => {
      return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: highAccuracy,
          timeout: timeoutMs,
          maximumAge: 0,
        });
      });
    };

    let position: GeolocationPosition;

    try {
      // First attempt: high accuracy, 10s timeout
      position = await executePositionRequest(true, 10000);
    } catch (err: any) {
      console.log(
        '[useCurrentLocation] First attempt failure callback exact error code:',
        err?.code,
        'message:',
        err?.message
      );

      // If timeout (code 3), retry once with low accuracy, 15s timeout
      if (err?.code === 3) {
        console.log('[useCurrentLocation] Retrying with enableHighAccuracy: false, timeout: 15000...');
        try {
          position = await executePositionRequest(false, 15000);
        } catch (retryErr: any) {
          console.log(
            '[useCurrentLocation] Retry failure callback exact error code:',
            retryErr?.code,
            'message:',
            retryErr?.message
          );
          setStatus('timeout');
          setErrorMessage(t('location.errors.timeout'));
          return null;
        }
      } else if (err?.code === 1) {
        // PERMISSION_DENIED
        setStatus('denied');
        setErrorMessage(t('location.errors.denied'));
        return null;
      } else if (err?.code === 2) {
        // POSITION_UNAVAILABLE
        setStatus('unavailable');
        setErrorMessage(t('location.errors.unavailable'));
        return null;
      } else {
        setStatus('unavailable');
        setErrorMessage(t('location.errors.unavailable'));
        return null;
      }
    }

    const { latitude, longitude, accuracy: acc } = position.coords;
    console.log('[useCurrentLocation] Resolved coords:', { latitude, longitude, accuracy: acc });

    // Boundary check for India
    if (!isWithinIndia(latitude, longitude)) {
      console.warn('[useCurrentLocation] Detected coordinates are outside India:', latitude, longitude);
      setStatus('idle');
      setIsOutsideIndia(true);
      setErrorMessage(t('location.outsideIndia'));
      return {
        lat: latitude,
        lng: longitude,
        accuracy: acc,
        isOutsideIndia: true,
      };
    }

    setLat(latitude);
    setLng(longitude);
    setAccuracy(acc);
    const approx = acc > 1000;
    setIsApproximate(approx);

    // Reverse geocode with Nominatim (one request, session cached)
    let fetchedAddress = '';
    try {
      fetchedAddress = await reverseGeocode(latitude, longitude);
      if (fetchedAddress) {
        setAddress(fetchedAddress);
      }
    } catch {
      // Non-fatal if reverse geocode fails
    }

    setStatus('success');
    return {
      lat: latitude,
      lng: longitude,
      accuracy: acc,
      address: fetchedAddress,
      isApproximate: approx,
      isOutsideIndia: false,
    };
  }, [t]);

  const retry = useCallback(() => {
    return locate();
  }, [locate]);

  return {
    status,
    lat,
    lng,
    accuracy,
    address,
    errorMessage,
    isApproximate,
    isOutsideIndia,
    locate,
    retry,
    clearError,
  };
}
export default useCurrentLocation;
