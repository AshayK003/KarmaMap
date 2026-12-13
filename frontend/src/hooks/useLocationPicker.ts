import { useCallback, useState } from 'react';
import { useGeolocation } from './useGeolocation';

export type LocationSource = 'gps' | 'cache' | 'manual' | 'map' | 'preset' | 'search';

export function useLocationPicker() {
  const geo = useGeolocation();
  const [picked, setPicked] = useState<{ lat: number; lng: number } | null>(null);
  const [pickedSource, setPickedSource] = useState<LocationSource>('preset');
  const [placeLabel, setPlaceLabel] = useState<string | null>(null);

  const lat = picked?.lat ?? geo.lat;
  const lng = picked?.lng ?? geo.lng;

  // Derived source: an explicit pick wins; otherwise reflect the geolocation
  // fix kind. Crucially the DEFAULT_CENTER fallback derives 'preset', NOT
  // 'gps' — VolunteerMap syncs the stored profile location only for
  // gps/manual/search picks, so a denied-GPS default must never overwrite it.
  const source: LocationSource = picked
    ? pickedSource
    : geo.fixKind === 'gps'
      ? 'gps'
      : geo.fixKind === 'cache'
        ? 'cache'
        : 'preset';

  const setLocation = useCallback(
    (newLat: number, newLng: number, src: LocationSource, label?: string) => {
      setPicked({ lat: newLat, lng: newLng });
      setPickedSource(src);
      setPlaceLabel(label ?? null);
    },
    [],
  );

  const useGps = useCallback(() => {
    setPicked(null);
    geo.refresh();
  }, [geo]);

  const usePreset = useCallback(
    (preset: { lat: number; lng: number }) => {
      setLocation(preset.lat, preset.lng, 'preset');
    },
    [setLocation],
  );

  return {
    lat,
    lng,
    source,
    geoLoading: geo.loading,
    geoError: geo.error,
    setLocation,
    useGps,
    usePreset,
    placeLabel,
    setFromMap: (newLat: number, newLng: number) => setLocation(newLat, newLng, 'map'),
    setFromSearch: (newLat: number, newLng: number, label: string) =>
      setLocation(newLat, newLng, 'search', label),
  };
}
