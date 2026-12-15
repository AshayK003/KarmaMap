import { ClipboardList, LoaderCircle, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Gig, GigStatus } from '../../types/database';
import { NgoGigCard } from '../NgoGigCard';

export type FilterKey = 'all' | GigStatus;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All gigs' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Closed' },
];

interface GigManagementListProps {
  gigs: Gig[];
  loading?: boolean;
  filter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  debouncedQuery: string;
  onClearSearch: () => void;
  onResetFilters: () => void;
  onUpdated: () => void;
}

export function GigManagementList({
  gigs,
  loading = false,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  debouncedQuery,
  onClearSearch,
  onResetFilters,
  onUpdated,
}: GigManagementListProps) {
  return (
    <div className="no-print space-y-4">
      {/* Search & Categories toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-4">
        <div className="space-y-0.5">
          <h2 className="text-lg font-semibold tracking-tight text-slate-800 dark:text-slate-100">
            Manage gigs
          </h2>
          <p className="text-xs font-semibold text-slate-500">
            Search your gigs and update their status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input Field */}
          <div className="relative w-full sm:w-64">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-500 select-none">
              <Search className="h-4 w-4" aria-hidden="true" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search gigs"
              aria-label="Search gigs"
              className="w-full pl-9 pr-8 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50/50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 transition-[color,background-color,border-color,opacity,transform] focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-500 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-300 font-semibold text-xs cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Pill Filters */}
          <Tabs value={filter} onValueChange={(v) => onFilterChange(v as FilterKey)}>
            <TabsList>
              {FILTERS.map((f) => (
                <TabsTrigger key={f.key} value={f.key}>
                  {f.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Gigs List Display */}
      {loading ? (
        <div
          className="flex flex-col items-center justify-center py-16 text-center"
          role="status"
          aria-label="Loading gigs"
        >
          <LoaderCircle className="h-8 w-8 animate-spin text-emerald-600" aria-hidden="true" />
          <p className="text-xs font-semibold text-slate-500 mt-3">Loading gigs…</p>
        </div>
      ) : gigs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-700 text-slate-500 mb-3">
            <ClipboardList className="h-6 w-6" aria-hidden="true" />
          </span>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            No gigs found
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-4 max-w-xs leading-relaxed font-semibold">
            {debouncedQuery || filter !== 'all'
              ? 'No gigs match your search or filter. Try clearing them.'
              : 'You have not posted any gigs yet. Create your first gig to start finding volunteers.'}
          </p>
          {debouncedQuery || filter !== 'all' ? (
            <Button variant="outline" size="sm" onClick={onResetFilters}>
              Clear search and filters
            </Button>
          ) : (
            <Link to="/ngo/create-gig" className={buttonVariants({ size: 'sm' })}>
              Create a gig
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {gigs.map((g) => (
            <NgoGigCard key={g.id} gig={g} onUpdated={onUpdated} />
          ))}
        </div>
      )}
    </div>
  );
}
