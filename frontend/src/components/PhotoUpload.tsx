import { Camera, Check } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { PhotoUploadStatus } from '../services/storage';
import { compressAndUpload, createLocalPreview, revokePreview } from '../services/storage';
import { logger } from '../utils/logger';

interface PhotoUploadProps {
  label: string;
  onUploadComplete: (url: string) => void;
}

const STATUS_LABELS: Record<PhotoUploadStatus, string> = {
  idle: 'Tap to capture or upload',
  compressing: 'Compressing…',
  uploading: 'Uploading…',
  done: 'Uploaded!',
  error: 'Upload failed',
};

export function PhotoUpload({ label, onUploadComplete }: PhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Unique per instance: the page renders before + after uploaders side by side.
  const inputId = useId();
  const { user } = useAuth();
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<PhotoUploadStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview) revokePreview(localPreview);
    };
  }, [localPreview]);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the input so re-selecting the same file fires change again.
    e.target.value = '';
    if (!file) return;
    if (!user) {
      setStatus('error');
      setErrorMessage('Please sign in to upload photos.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus('error');
      setErrorMessage(`File too large (max 10MB). Got ${(file.size / 1024 / 1024).toFixed(1)}MB`);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setStatus('error');
      // iPhone shoots HEIC by default, which browsers can't decode — tell the
      // user how to fix it instead of a dead-end "invalid" message.
      setErrorMessage(
        'Unsupported photo format (iPhone saves HEIC by default — switch to Settings → Camera → Formats → Most Compatible). Use JPEG, PNG, or WebP.',
      );
      return;
    }
    if (localPreview) revokePreview(localPreview);
    const preview = createLocalPreview(file);
    setLocalPreview(preview);
    setUploadedUrl(null);
    setErrorMessage(null);
    setStatus('compressing');

    try {
      const url = await compressAndUpload(
        user.id,
        file,
        label.toLowerCase().includes('before') ? 'before' : 'after',
        setStatus,
      );
      setUploadedUrl(url);
      onUploadComplete(url);
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const isBusy = status === 'compressing' || status === 'uploading';
  const displaySrc = status === 'done' && uploadedUrl ? uploadedUrl : localPreview;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-gray-700 dark:text-slate-200">
        {label}
      </label>
      <button
        type="button"
        aria-label={label ? `Upload ${label.toLowerCase()}` : 'Upload photo'}
        onClick={() => {
          if (!isBusy) inputRef.current?.click();
        }}
        disabled={isBusy}
        className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 disabled:cursor-wait disabled:opacity-70"
        style={{
          borderColor: status === 'error' ? '#fca5a5' : status === 'done' ? '#6ee7b7' : '#6ee7b7',
          backgroundColor:
            status === 'error' ? '#fef2f2' : status === 'done' ? '#ecfdf5' : '#ecfdf5',
        }}
      >
        {displaySrc ? (
          <img
            src={displaySrc}
            alt={label}
            className="w-full h-auto rounded-lg object-contain"
            onError={() => logger.error('Photo display failed:', displaySrc)}
          />
        ) : (
          <Camera className="h-8 w-8 text-slate-400" />
        )}
      </button>

      <div className="flex items-center gap-2 min-h-[20px]">
        {status === 'compressing' && (
          <span className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
            Compressing image…
          </span>
        )}
        {status === 'uploading' && (
          <span className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
            Uploading…
          </span>
        )}
        {status === 'done' && (
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Photo uploaded
          </span>
        )}
        {status === 'error' && (
          <span className="text-xs font-medium text-red-600 dark:text-red-400">
            {errorMessage ?? 'Upload failed — tap to retry'}
          </span>
        )}
        {status === 'idle' && (
          <span className="text-xs text-gray-500 dark:text-slate-400">{STATUS_LABELS.idle}</span>
        )}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={handleChange}
      />
    </div>
  );
}
