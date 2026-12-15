import { ArrowUpRight, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '../../context/AuthContext';
import { updateNgoUpi, uploadNgoQrCode } from '../../services/ngo';

interface DonationSettingsCardProps {
  currentUpiId?: string | null;
  currentQrUrl?: string | null;
  ngoId?: string;
}

export function DonationSettingsCard({
  currentUpiId,
  currentQrUrl,
  ngoId,
}: DonationSettingsCardProps) {
  const { refreshProfile } = useAuth();
  const [upiId, setUpiId] = useState(currentUpiId ?? '');
  const [upiSaving, setUpiSaving] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep the input in sync when the profile finishes loading (or refreshes
  // after a save) instead of only capturing the first render's value.
  useEffect(() => {
    setUpiId(currentUpiId ?? '');
  }, [currentUpiId]);

  const handleSaveUpi = useCallback(async () => {
    if (!upiId.trim()) return;
    setUpiSaving(true);
    try {
      await updateNgoUpi(upiId.trim());
      await refreshProfile();
      toast.success('UPI ID updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update UPI ID');
    } finally {
      setUpiSaving(false);
    }
  }, [upiId, refreshProfile]);

  const handleQrUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !ngoId) return;
      setQrUploading(true);
      try {
        await uploadNgoQrCode(file, ngoId);
        await refreshProfile();
        toast.success('QR code uploaded');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to upload QR code');
      } finally {
        setQrUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [ngoId, refreshProfile],
  );

  const handleCopyUpi = useCallback(async () => {
    if (!currentUpiId) return;
    try {
      await navigator.clipboard.writeText(currentUpiId);
      toast.success('UPI ID copied');
    } catch {
      toast.error('Failed to copy');
    }
  }, [currentUpiId]);

  const upiUnchanged = upiId.trim() === (currentUpiId ?? '');

  return (
    <Card className="no-print space-y-6">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-slate-800 dark:text-slate-100">
          Donation settings
        </h2>
        <p className="text-xs font-semibold text-slate-500 mt-1">
          Set up your UPI ID so supporters can donate directly to your NGO. KarmaMap never processes
          or holds money.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-3">
          <label
            htmlFor="upi-id"
            className="text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            UPI ID
          </label>
          <div className="flex gap-2">
            <input
              id="upi-id"
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="ngo@upi"
              inputMode="text"
              autoComplete="off"
              className="flex-1 min-w-0 px-3 py-2 text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50/50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-[color,background-color,border-color,opacity,transform] focus:border-emerald-500 focus:outline-hidden"
            />
            <Button
              onClick={handleSaveUpi}
              disabled={upiSaving || !upiId.trim() || upiUnchanged}
              size="sm"
              className="shrink-0"
            >
              {upiSaving ? 'Saving…' : 'Save'}
            </Button>
          </div>
          {currentUpiId && (
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-slate-500">Current:</span>
              <code className="text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-md break-all">
                {currentUpiId}
              </code>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 underline underline-offset-2 cursor-pointer"
              >
                Copy
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">QR code</p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleQrUpload}
              className="hidden"
              aria-label="Upload QR code"
              id="qr-upload"
              disabled={qrUploading}
            />
            <label
              htmlFor="qr-upload"
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-xs"
              aria-disabled={qrUploading}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {qrUploading ? 'Uploading…' : 'Upload QR'}
            </label>
            {currentQrUrl && (
              <a
                href={currentQrUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 underline underline-offset-2"
              >
                View current
              </a>
            )}
          </div>
          <p className="text-[11px] font-medium text-slate-500">PNG, JPEG, or WebP, up to 5 MB.</p>
          {currentQrUrl && (
            <img
              src={currentQrUrl}
              alt="UPI QR code"
              className="w-28 h-28 object-contain rounded-xl border border-slate-200 dark:border-slate-600"
            />
          )}
          {!currentQrUrl && (
            <p className="text-[11px] font-medium text-slate-500">No QR code uploaded yet.</p>
          )}
        </div>
      </div>

      {currentUpiId && ngoId && (
        <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
          <Link
            to={`/ngo/${ngoId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
          >
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            View your public donation page
          </Link>
        </div>
      )}
    </Card>
  );
}
