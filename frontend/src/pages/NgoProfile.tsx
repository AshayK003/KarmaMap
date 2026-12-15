import { Banknote, Building2, Check, CircleDollarSign, Copy } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { fetchPublicNgoProfile } from '../services/ngo';
import type { Profile } from '../types/database';
import { formatDate } from '../utils/format';
import { logger } from '../utils/logger';

export function NgoProfile() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [copied, setCopied] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: retryCount is an intentional trigger for the refetch
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    fetchPublicNgoProfile(id)
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        logger.error('[NgoProfile] Failed to load profile:', err);
        setLoadFailed(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, retryCount]);

  const handleCopyUpi = useCallback(async () => {
    if (!profile?.upi_id) return;
    try {
      await navigator.clipboard.writeText(profile.upi_id);
      setCopied(true);
      toast.success('UPI ID copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy UPI ID');
    }
  }, [profile?.upi_id]);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
          <p className="text-xs font-bold text-slate-500">Loading NGO profile…</p>
        </div>
      </div>
    );
  }

  if (loadFailed) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200">
            Couldn’t load this profile
          </h2>
          <p className="text-xs font-semibold text-slate-500">
            Check your connection and try again.
          </p>
          <Button size="sm" onClick={() => setRetryCount((c) => c + 1)}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200">
            NGO not found
          </h2>
          <p className="text-xs font-semibold text-slate-500">
            This NGO profile doesn’t exist or may have been removed.
          </p>
          <Link to="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Go home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-slate-50 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="bg-white dark:bg-slate-800 p-6 sm:p-8 text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
              <Building2
                className="h-8 w-8 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
            </div>
            <h1 className="text-2xl font-semibold text-slate-800 dark:text-slate-100">
              {profile.name}
            </h1>
            {profile.bio && (
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 max-w-lg">
                {profile.bio}
              </p>
            )}
            <p className="text-xs font-semibold text-slate-500">
              Member since {formatDate(profile.created_at, { month: 'long', year: 'numeric' })}
            </p>
          </div>
        </Card>

        {profile.upi_id ? (
          <Card className="bg-white dark:bg-slate-800 p-6 sm:p-8">
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100 mb-2">
              Support {profile.name}
            </h2>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
              Donate directly via UPI. KarmaMap never processes or holds your money.
            </p>

            <div className="space-y-5">
              {profile.upi_qr_url && (
                <div className="flex justify-center">
                  <img
                    src={profile.upi_qr_url}
                    alt={`${profile.name} UPI QR code`}
                    className="w-48 h-48 object-contain rounded-xl border border-slate-200 dark:border-slate-600"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
                <code className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-sm font-mono font-bold text-slate-700 dark:text-slate-200 break-all text-center">
                  {profile.upi_id}
                </code>
                <Button onClick={handleCopyUpi} variant={copied ? 'default' : 'outline'} size="sm">
                  {copied ? (
                    <Check className="h-4 w-4 mr-1.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4 mr-1.5" aria-hidden="true" />
                  )}
                  {copied ? 'Copied' : 'Copy UPI ID'}
                </Button>
              </div>

              <div className="flex justify-center">
                <a
                  href={`upi://pay?pa=${encodeURIComponent(profile.upi_id)}&pn=${encodeURIComponent(profile.name)}&tn=Donation via KarmaMap`}
                  className={`${buttonVariants({ size: 'lg' })} gap-2`}
                >
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                  Donate via UPI
                </a>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="bg-white dark:bg-slate-800 p-6 sm:p-8 text-center">
            <div className="flex flex-col items-center gap-3 py-4">
              <CircleDollarSign
                className="h-10 w-10 text-slate-300 dark:text-slate-600"
                aria-hidden="true"
              />
              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                This NGO hasn’t set up donation info yet.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
