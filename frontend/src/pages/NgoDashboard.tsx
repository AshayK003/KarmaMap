import { CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AnalyticsCharts } from '../components/AnalyticsCharts';
import { DashboardCard } from '../components/DashboardCard';
import { DonationSettingsCard } from '../components/ngo/DonationSettingsCard';
import { type FilterKey, GigManagementList } from '../components/ngo/GigManagementList';
import { useAuth } from '../context/AuthContext';
import { useRealtimeGigs } from '../hooks/useRealtimeGigs';
import { fetchNgoAnalytics } from '../services/gigs';
import { formatDate } from '../utils/format';
import { logger } from '../utils/logger';

export function NgoDashboard() {
  const { profile } = useAuth();
  const { gigs, refetch, loading: gigsLoading } = useRealtimeGigs(profile?.id);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [analytics, setAnalytics] = useState<{
    total_hours: number;
    completed_gigs: number;
    total_gigs: number;
    chart_data: Array<{ name: string; volunteers: number; completed: number }>;
  } | null>(null);
  const analyticsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: gigs is an intentional trigger for the debounced analytics refetch
  useEffect(() => {
    if (analyticsTimer.current) clearTimeout(analyticsTimer.current);
    analyticsTimer.current = setTimeout(() => {
      fetchNgoAnalytics().then(setAnalytics).catch(logger.error);
    }, 2000);
    return () => {
      if (analyticsTimer.current) clearTimeout(analyticsTimer.current);
    };
  }, [gigs]);

  // Debounce search input by 250ms to avoid filtering on every keystroke
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [searchQuery]);

  // Combine category filter AND debounced search filter
  const filteredGigs = useMemo(() => {
    let result = gigs;
    if (filter !== 'all') {
      result = result.filter((g) => g.status === filter);
    }
    if (debouncedQuery.trim() !== '') {
      const q = debouncedQuery.toLowerCase();
      result = result.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          (g.required_skills ?? []).some((skill) => skill.toLowerCase().includes(q)),
      );
    }
    return result;
  }, [gigs, filter, debouncedQuery]);

  const handlePrint = () => window.print();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 print:p-8">
      {/* Header */}
      <Card className="no-print p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar size="lg" alt={profile?.name ?? 'NGO'} />

            <div className="space-y-0.5">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-100">
                NGO dashboard
              </h1>
              <p className="text-xs font-bold text-slate-500">
                Coordinate gigs, track impact, and manage your volunteer community.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/ngo/create-gig"
              className={`${buttonVariants({ size: 'sm' })} sm:size-default`}
            >
              Create a gig
            </Link>
            <Button variant="outline" size="sm" className="sm:size-default" onClick={handlePrint}>
              Export report
            </Button>
          </div>
        </div>
      </Card>

      {/* Print-only simple header to save ink and look professional */}
      <div className="print-only hidden border-b border-gray-200 dark:border-slate-700 pb-4">
        <h1 className="text-3xl font-bold text-emerald-800 dark:text-emerald-400">
          {profile?.name || 'NGO'} Impact Summary
        </h1>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          Generated on {formatDate(new Date(), { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <DashboardCard
          title="Total volunteer hours"
          value={analytics?.total_hours ?? 0}
          icon={<Clock className="h-5 w-5" aria-hidden="true" />}
          subtitle="Impact hours generated"
        />
        <DashboardCard
          title="Completed gigs"
          value={analytics?.completed_gigs ?? 0}
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          subtitle="Successful events closed"
        />
        <DashboardCard
          title="Total gigs hosted"
          value={analytics?.total_gigs ?? gigs.length}
          icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
          subtitle="Active & past opportunities"
        />
      </div>

      {/* Analytics chart */}
      <Card className="p-5">
        <h2 className="text-base font-semibold tracking-tight text-slate-800 dark:text-slate-100 mb-4">
          Volunteers and completions
        </h2>
        <AnalyticsCharts data={analytics?.chart_data ?? []} />
      </Card>

      <DonationSettingsCard
        currentUpiId={profile?.upi_id}
        currentQrUrl={profile?.upi_qr_url}
        ngoId={profile?.id}
      />

      <GigManagementList
        gigs={filteredGigs}
        loading={gigsLoading}
        filter={filter}
        onFilterChange={setFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        debouncedQuery={debouncedQuery}
        onClearSearch={() => {
          setSearchQuery('');
          setDebouncedQuery('');
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setDebouncedQuery('');
          setFilter('all');
        }}
        onUpdated={refetch}
      />
    </div>
  );
}
