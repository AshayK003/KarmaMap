import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CENTER } from '../../utils/geo';
import { useLocationPicker } from '../useLocationPicker';

type GeoOk = (pos: { coords: { latitude: number; longitude: number } }) => void;
type GeoErr = (err: { message: string }) => void;

function mockGeolocation(impl: (ok: GeoOk, err: GeoErr) => void) {
  Object.defineProperty(window.navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition: vi.fn(impl) },
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useLocationPicker source derivation', () => {
  it('denied GPS with no cache derives preset (never gps) at DEFAULT_CENTER', async () => {
    mockGeolocation((_ok, err) => err({ message: 'denied' }));
    const { result } = renderHook(() => useLocationPicker());
    await waitFor(() => expect(result.current.geoLoading).toBe(false));
    expect(result.current.source).toBe('preset');
    expect(result.current.lat).toBe(DEFAULT_CENTER[0]);
    expect(result.current.lng).toBe(DEFAULT_CENTER[1]);
  });

  it('live GPS fix derives gps source with fix coords', async () => {
    mockGeolocation((ok) => ok({ coords: { latitude: 26.852, longitude: 80.912 } }));
    const { result } = renderHook(() => useLocationPicker());
    await waitFor(() => expect(result.current.source).toBe('gps'));
    expect(result.current.lat).toBe(26.852);
    expect(result.current.lng).toBe(80.912);
  });

  it('cached position derives cache source when GPS is denied', async () => {
    localStorage.setItem(
      'karmamap_last_position',
      JSON.stringify({ coords: [28.6, 77.2], savedAt: Date.now() }),
    );
    mockGeolocation((_ok, err) => err({ message: 'denied' }));
    const { result } = renderHook(() => useLocationPicker());
    await waitFor(() => expect(result.current.geoLoading).toBe(false));
    expect(result.current.source).toBe('cache');
    expect(result.current.lat).toBe(28.6);
    expect(result.current.lng).toBe(77.2);
  });
});
