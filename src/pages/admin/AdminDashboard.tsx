import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { RunRatio } from '../../components/ui/RunRatio';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { cls } from '../../components/ui/styles';
import { formatDate, formatDateTime, percent } from '../../lib/format';

export const AdminDashboard: React.FC = () => {
  const { users, qcRuns, domains, platformSettings, currentUser } = useApp();
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);

  const pending = users.filter((u) => u.status === 'PENDING_APPROVAL');
  const verifying = users.filter((u) => u.status === 'PENDING_EMAIL');
  const active = users.filter((u) => u.status === 'ACTIVE');

  const scopedRuns = useMemo(
    () => qcRuns.filter((r) => matchesDateFilter(r.createdAt, dateFilter)),
    [qcRuns, dateFilter]
  );

  const completed = scopedRuns.filter((r) => r.status === 'COMPLETED');
  const failed = scopedRuns.filter((r) => r.status === 'FAILED');
  const checks = completed.reduce((sum, r) => sum + r.summary.total, 0);
  const flagged = completed.reduce((sum, r) => sum + r.summary.flagged, 0);

  const recentRuns = [...scopedRuns].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const domainRows = domains
    .filter((d) => d.domain !== '*')
    .sort((a, b) => b.userCount - a.userCount)
    .slice(0, 6);

  return (
    <div>
      <PageHeader
        breadcrumb="Overview"
        title="Dashboard"
        description={`Signed in as ${currentUser.email}. Review access requests, QC activity and domain health.`}
        actions={<DateRangeFilter value={dateFilter} onChange={setDateFilter} />}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Active users" value={active.length} sub={`${users.length} total accounts`} />
        <Kpi
          label="Awaiting approval"
          value={pending.length}
          sub={`${verifying.length} still verifying email`}
          tone={pending.length > 0 ? 'text-flag' : undefined}
          to="/admin/users?tab=pending"
        />
        <Kpi
          label="Completed runs"
          value={completed.length}
          sub={`${failed.length} failed · ${qcRuns.length} total all time`}
        />
        <Kpi
          label="Checks flagged"
          value={`${percent(flagged, checks)}%`}
          sub={`Below ${platformSettings.confidenceThreshold}% confidence threshold`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className={`${cls.card} min-w-0`}>
          <div className={cls.cardHead}>
            <h2 className={cls.cardTitle}>Recent QC runs</h2>
            <Link to="/admin/runs" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
              All runs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentRuns.length === 0 ? (
            <EmptyState title="No runs in this date range" description="Choose another date range or wait for new runs." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-line bg-canvas/50">
                  <tr>
                    <th className={cls.th}>Run</th>
                    <th className={cls.th}>User</th>
                    <th className={cls.th}>Results</th>
                    <th className={cls.th}>Status</th>
                    <th className={cls.th}>Started</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentRuns.map((r) => (
                    <tr key={r.id} className="hover:bg-canvas/50">
                      <td className={`${cls.td} font-mono text-[12px] font-medium text-ink`}>{r.id}</td>
                      <td className={cls.td}>
                        <div className="font-medium text-ink">{r.userName}</div>
                        <div className="font-mono text-[11px] text-ink-3">{r.userEmail}</div>
                      </td>
                      <td className={cls.td}>
                        {r.status === 'COMPLETED' ? <RunRatio summary={r.summary} /> : <span className="text-ink-4">—</span>}
                      </td>
                      <td className={cls.td}>
                        <StatusPill value={r.status} />
                      </td>
                      <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="space-y-6 self-start">
          <section className={cls.card}>
            <div className={cls.cardHead}>
              <h2 className={cls.cardTitle}>Awaiting approval</h2>
              <span className="font-mono text-[12px] text-ink-3">{pending.length}</span>
            </div>
            {pending.length === 0 ? (
              <EmptyState title="Nothing to approve" description="New verified sign-ups appear here." />
            ) : (
              <ul className="divide-y divide-line">
                {pending.slice(0, 4).map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-ink">{u.fullName}</div>
                      <div className="truncate font-mono text-[11px] text-ink-3">{u.email}</div>
                    </div>
                    <Link to="/admin/users?tab=pending" className="shrink-0 text-[13px] font-medium text-accent hover:underline">
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={cls.card}>
            <div className={cls.cardHead}>
              <h2 className={cls.cardTitle}>Domain health</h2>
              <Link to="/admin/settings" className="text-[13px] font-medium text-accent hover:underline">
                Manage
              </Link>
            </div>
            <ul className="divide-y divide-line">
              {domainRows.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[12px] text-ink">{d.domain}</div>
                    <div className="text-[11px] text-ink-3">
                      {d.userCount} users · {d.runsThisMonth} runs · {formatDate(d.lastActivityAt)}
                    </div>
                  </div>
                  <StatusPill value={d.status ?? 'ALLOWED'} label={d.status === 'BLOCKED' ? 'Blocked' : 'Allowed'} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

const Kpi: React.FC<{ label: string; value: number | string; sub: string; tone?: string; to?: string }> = ({
  label,
  value,
  sub,
  tone,
  to,
}) => {
  const body = (
    <>
      <div className="text-[12px] font-medium text-ink-3">{label}</div>
      <div className={`mt-2 font-mono text-[26px] font-semibold tabular-nums ${tone ?? 'text-ink'}`}>{value}</div>
      <div className="mt-1 text-[12px] text-ink-3">{sub}</div>
    </>
  );
  return to ? (
    <Link to={to} className={`${cls.card} block p-5 transition hover:border-line-strong`}>
      {body}
    </Link>
  ) : (
    <div className={`${cls.card} p-5`}>{body}</div>
  );
};
