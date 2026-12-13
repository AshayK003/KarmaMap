import { DEFAULT_CENTER } from '../utils/geo';
import { PlaceSearch } from './PlaceSearch';

/** Neutral fallback preset matching the app's default map center. */
const DEFAULT_CENTER_PRESET = {
  lat: DEFAULT_CENTER[0],
  lng: DEFAULT_CENTER[1],
  label: 'Default center (New Delhi)',
};

const SOURCE_LABELS: Record<string, string> = {
  gps: 'GPS',
  cache: 'last known location',
  manual: 'entered manually',
  map: 'picked on map',
  preset: 'preset location',
  search: 'search result',
};

interface LocationPickerProps {
  lat: number;
  lng: number;
  source: string;
  hideTitle?: boolean;
  placeLabel?: string | null;
  geoError?: string | null;
  onUseGps: () => void;
  onPreset: (preset: { lat: number; lng: number }) => void;
  onManualApply: (lat: number, lng: number) => void;
  onSearchSelect: (lat: number, lng: number, label: string) => void;
  mapHint?: string;
}

export function LocationPicker({
  lat,
  lng,
  source,
  hideTitle = false,
  placeLabel,
  geoError,
  onUseGps,
  onPreset,
  onManualApply,
  onSearchSelect,
  mapHint = 'Tap the map below to set location',
}: LocationPickerProps) {
  const handleManual = (form: FormData) => {
    const latVal = Number(form.get('manual_lat'));
    const lngVal = Number(form.get('manual_lng'));
    if (!Number.isFinite(latVal) || !Number.isFinite(lngVal)) return;
    if (latVal < -90 || latVal > 90 || lngVal < -180 || lngVal > 180) return;
    onManualApply(latVal, lngVal);
  };

  return (
    <div className="p-4 border rounded-lg bg-white dark:bg-slate-800 border-slate-200 shadow-sm dark:border-slate-700 dark:shadow-none">
      {!hideTitle && <h2 className="text-lg font-bold mb-2">Location</h2>}
      {placeLabel && source === 'search' ? (
        <p className="mt-1 text-xs text-gray-700 dark:text-slate-200">{placeLabel}</p>
      ) : null}
      <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
        {lat.toFixed(5)}, {lng.toFixed(5)}{' '}
        <span className="text-emerald-600 dark:text-emerald-400">
          ({SOURCE_LABELS[source] ?? source})
        </span>
      </p>
      {geoError && (source === 'gps' || source === 'cache' || source === 'preset') && (
        <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">GPS: {geoError}</p>
      )}

      <div className="mt-3">
        <PlaceSearch onSelect={(place) => onSearchSelect(place.lat, place.lng, place.label)} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onUseGps}
          className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
        >
          Use GPS
        </button>
        <button
          type="button"
          onClick={() => onPreset(DEFAULT_CENTER_PRESET)}
          className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
        >
          {DEFAULT_CENTER_PRESET.label}
        </button>
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-gray-600 dark:text-slate-300 py-1">
          Manual coordinates
        </summary>
        <form
          className="mt-2 grid grid-cols-2 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleManual(new FormData(e.currentTarget));
          }}
        >
          <div>
            <label htmlFor="manual-lat" className="text-xs text-gray-500 dark:text-slate-400">
              Latitude
            </label>
            <input
              id="manual-lat"
              name="manual_lat"
              type="number"
              step="any"
              defaultValue={lat.toFixed(5)}
              key={`lat-${lat}`}
              className="mt-0.5 w-full rounded border px-2 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="manual-lng" className="text-xs text-gray-500 dark:text-slate-400">
              Longitude
            </label>
            <input
              id="manual-lng"
              name="manual_lng"
              type="number"
              step="any"
              defaultValue={lng.toFixed(5)}
              key={`lng-${lng}`}
              className="mt-0.5 w-full rounded border px-2 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 rounded-lg bg-emerald-100 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
          >
            Apply coordinates
          </button>
        </form>
      </details>

      <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">{mapHint}</p>
    </div>
  );
}
