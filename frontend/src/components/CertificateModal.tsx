import { Printer, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Participation } from '../types/database';
import { formatDate } from '../utils/format';
import { Certificate } from './Certificate';

const confetti = () => import('canvas-confetti').then((m) => m.default);

export interface SelectedCertificate {
  participation: Participation;
  title: string;
  date: string;
}

interface CertificateModalProps {
  cert: SelectedCertificate | null;
  volunteerName: string;
  verifyUrl?: string;
  onClose: () => void;
}

export function CertificateModal({
  cert,
  volunteerName,
  verifyUrl,
  onClose,
}: CertificateModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Move focus into the dialog on open and close on Escape.
  useEffect(() => {
    if (!cert) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cert, onClose]);

  // Keep Tab cycling inside the dialog while it is open.
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const els = containerRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!els?.length) return;
    const first = els[0];
    const last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!cert) return null;

  return (
    <div
      ref={containerRef}
      onKeyDown={trapTab}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs p-4 no-print animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Certificate of Impact"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-slate-800 p-6 shadow-2xl dark:shadow-none dark:shadow-slate-900/50 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Close button */}
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close certificate"
          className="no-print absolute top-4 right-4 rounded-full p-2 text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-300 transition-[color,background-color,border-color,opacity,transform] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="mt-3">
          <Certificate
            volunteerName={volunteerName}
            participation={cert.participation}
            gigTitle={cert.title}
            orgName={
              (
                cert.participation as Participation & {
                  gigs?: { profiles?: { name: string } };
                }
              ).gigs?.profiles?.name
            }
            completedDate={formatDate(cert.date, {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
            verifyUrl={verifyUrl}
          />
        </div>

        <div className="no-print mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              window.print();
              void confetti().then((f) =>
                f({
                  particleCount: 80,
                  spread: 60,
                  origin: { y: 0.7 },
                  colors: ['#10b981', '#059669', '#34d399', '#6366f1', '#a855f7'],
                }),
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 dark:bg-slate-900 hover:bg-slate-900 dark:hover:bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white shadow-md dark:shadow-none dark:shadow-slate-900/50 shadow-slate-800/10 transition-[color,background-color,border-color,opacity,transform] cursor-pointer active:scale-95"
          >
            <Printer className="h-4 w-4 inline" /> Print Certificate
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 px-5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-[color,background-color,border-color,opacity,transform] cursor-pointer active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
