import { AlertTriangle, Calendar, Clock, LoaderCircle, MapPin } from 'lucide-react';
import { memo, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { updateGigStatus } from '../services/gigs';
import type { Gig, GigStatus } from '../types/database';
import { formatDate } from '../utils/format';
import { parseGigLocation } from '../utils/geo';
import { logger } from '../utils/logger';

interface NgoGigCardProps {
  gig: Gig;
  onUpdated: () => void;
}

const STATUS_THEME: Record<
  GigStatus,
  { bg: string; text: string; border: string; dot: string; label: string }
> = {
  open: {
    bg: 'bg-emerald-50/70 dark:bg-emerald-900/30',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-200/50 dark:border-slate-700',
    dot: 'bg-emerald-500',
    label: 'Open for volunteers',
  },
  in_progress: {
    bg: 'bg-blue-50/70 dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-400',
    border: 'border-blue-200/50 dark:border-slate-700',
    dot: 'bg-blue-500 animate-pulse',
    label: 'In progress',
  },
  completed: {
    bg: 'bg-slate-50/70 dark:bg-slate-800/70',
    text: 'text-slate-700 dark:text-slate-200',
    border: 'border-slate-200/50 dark:border-slate-700/50',
    dot: 'bg-slate-400',
    label: 'Completed',
  },
  cancelled: {
    bg: 'bg-rose-50/70 dark:bg-rose-900/30',
    text: 'text-rose-700 dark:text-rose-400',
    border: 'border-rose-200/50 dark:border-slate-700',
    dot: 'bg-rose-500',
    label: 'Closed',
  },
};

function LocationDisplay({ gig }: { gig: Gig }) {
  const parsed = parseGigLocation(gig.location);
  if (!parsed) return null;
  return (
    <span
      className="flex items-center gap-1 select-none"
      title={`${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`}
    >
      <MapPin className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      <span className="truncate max-w-[200px]">
        {gig.location_label || `${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)}`}
      </span>
    </span>
  );
}

export const NgoGigCard = memo(function NgoGigCard({ gig, onUpdated }: NgoGigCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingClose, setConfirmingClose] = useState(false);

  const gigDate = new Date(gig.gig_date);
  const dateIsValid = !Number.isNaN(gigDate.getTime());
  const timePart = dateIsValid ? gigDate.toTimeString().slice(0, 5) : '';

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      onUpdated();
    } catch (err) {
      const msg = (err as { message?: string })?.message ?? String(err);
      logger.error('[NgoGigCard] Action failed:', err);
      setError(msg);
    } finally {
      setBusy(false);
      setConfirmingClose(false);
    }
  };

  const setStatus = (status: GigStatus) =>
    runAction(async () => {
      await updateGigStatus(gig.id, status);
    });

  const isTerminal = gig.status === 'completed' || gig.status === 'cancelled';

  const fillRate =
    gig.volunteers_needed > 0 ? (gig.volunteers_joined / gig.volunteers_needed) * 100 : 0;
  const cappedFillRate = Math.min(fillRate, 100);
  const progressTheme = fillRate >= 50 ? 'bg-emerald-500' : 'bg-amber-500';

  const currentTheme = STATUS_THEME[gig.status];
  const spinner = busy ? (
    <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
  ) : null;

  return (
    <article className="group relative overflow-hidden rounded-xl border border-slate-100 bg-white p-5 shadow-xs hover:border-emerald-100 dark:border-slate-700 dark:bg-slate-800 dark:shadow-none dark:hover:border-slate-600 transition-[color,background-color,border-color,opacity,transform] duration-300 ease-out">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-emerald-900 dark:group-hover:text-emerald-400 transition-colors">
              {gig.title}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${currentTheme.bg} ${currentTheme.text} ${currentTheme.border}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${currentTheme.dot}`} />
              {currentTheme.label}
            </span>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium line-clamp-2 pt-0.5">
            {gig.description}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-semibold pt-1 tabular-nums">
            <span className="flex items-center gap-1 select-none">
              <Calendar className="h-4 w-4 text-slate-500" aria-hidden="true" />
              {formatDate(gig.gig_date, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            {timePart && (
              <span className="flex items-center gap-1 select-none">
                <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                {timePart}
              </span>
            )}
            <LocationDisplay gig={gig} />
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-100/50 p-3 max-w-xl dark:bg-slate-800 dark:border-slate-700/50">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-500 dark:text-slate-400">Spots filled</span>
              <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md font-bold text-[11px] tabular-nums dark:text-emerald-400 dark:bg-emerald-900/30">
                {gig.volunteers_joined} / {gig.volunteers_needed} spots ({Math.round(fillRate)}%)
              </span>
            </div>
            <Progress value={cappedFillRate} indicatorClassName={progressTheme} />
          </div>

          {(gig.required_skills ?? []).length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {(gig.required_skills ?? []).map((s) => (
                <span
                  key={s}
                  className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          className="mt-3 flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-900/30 dark:border-rose-900/50 dark:text-rose-400"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
          {error}
        </div>
      )}

      <div className="no-print mt-5 flex flex-wrap items-center gap-2 border-t border-slate-50 dark:border-slate-700 pt-4">
        {!isTerminal && confirmingClose ? (
          <>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1">
              Close this gig? Volunteers will no longer see it on the map.
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmingClose(false)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
            >
              Keep gig
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setStatus('cancelled')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
            >
              {spinner}
              Close gig
            </button>
          </>
        ) : (
          <>
            {!isTerminal && (
              <>
                {gig.status === 'open' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setStatus('in_progress')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
                  >
                    {spinner}
                    Start gig
                  </button>
                )}
                {(gig.status === 'open' || gig.status === 'in_progress') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setStatus('completed')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
                  >
                    {spinner}
                    Mark completed
                  </button>
                )}
                {(gig.status === 'open' || gig.status === 'in_progress') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmingClose(true)}
                    className="inline-flex items-center justify-center rounded-lg border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:border-rose-300 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-900/30 dark:hover:border-rose-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
                  >
                    Close gig
                  </button>
                )}
              </>
            )}
            {gig.status === 'cancelled' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setStatus('open')}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-600 hover:bg-emerald-50 hover:border-emerald-300 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-900/30 dark:hover:border-emerald-700 transition-[color,background-color,border-color,opacity,transform] duration-200 disabled:opacity-50"
              >
                {spinner}
                Reopen gig
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
});
