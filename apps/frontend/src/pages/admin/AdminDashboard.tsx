import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { cls } from '../../components/ui/styles';
import { formatDateTime, formatTime, humanize, percent } from '../../lib/format';

export const AdminDashboard: React.FC = () => {
  const { users, qcRuns, platformSettings, currentUser, auditLogs } = useApp();
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);

  const pending = users.filter((u) => u.status === 'PENDING_EMAIL' || u.status === 'PENDING_APPROVAL');
  const active = users.filter((u) => u.status === 'ACTIVE');

  const scopedRuns = useMemo(
    () => qcRuns.filter((r) => matchesDateFilter(r.createdAt, dateFilter)),
    [qcRuns, dateFilter]
  );

  const recentSignups = useMemo(
    () =>
      users
        .filter((u) => matchesDateFilter(u.createdAt, dateFilter))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [users, dateFilter]
  );

  const recentActivity = useMemo(
    () =>
      auditLogs
        .filter((l) => matchesDateFilter(l.createdAt, dateFilter))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8),
    [auditLogs, dateFilter]
  );

  const completed = scopedRuns.filter((r) => r.status === 'COMPLETED');
  const failed = scopedRuns.filter((r) => r.status === 'FAILED');
  const checks = completed.reduce((sum, r) => sum + r.summary.total, 0);
  const flagged = completed.reduce((sum, r) => sum + r.summary.flagged, 0);

  return (
    <div>
      <PageHeader
        breadcrumb="Overview"
        title="Dashboard"
        description={`Signed in as ${currentUser.email}. Review recent sign-ups, QC activity and audit events.`}
        actions={<DateRangeFilter value={dateFilter} onChange={setDateFilter} />}
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Active users" value={active.length} sub={`${users.length} total accounts`} />
        <Kpi
          label="Pending activation"
          value={pending.length}
          sub="Awaiting email link verification"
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
            <h2 className={cls.cardTitle}>Recent signup users</h2>
            <Link to="/admin/users?tab=all" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
              All users <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentSignups.length === 0 ? (
            <EmptyState title="No sign-ups in this date range" description="Choose another date range to see earlier sign-ups." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-line bg-canvas/50">
                  <tr>
                    <th className={cls.th}>User</th>
                    <th className={cls.th}>Company</th>
                    <th className={cls.th}>Domain</th>
                    <th className={cls.th}>Status</th>
                    <th className={cls.th}>Signed up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentSignups.map((u) => (
                    <tr key={u.id} className="hover:bg-canvas/50">
                      <td className={cls.td}>
                        <div className="font-medium text-ink">{u.fullName}</div>
                        <div className="font-mono text-[11px] text-ink-3">{u.email}</div>
                      </td>
                      <td className={`${cls.td} text-ink-2`}>{u.companyName}</td>
                      <td className={`${cls.td} font-mono text-[12px]`}>{u.domain}</td>
                      <td className={cls.td}>
                        <StatusPill value={u.status} />
                      </td>
                      <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDateTime(u.createdAt)}</td>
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
              <h2 className={cls.cardTitle}>Pending activation</h2>
              <span className="font-mono text-[12px] text-ink-3">{pending.length}</span>
            </div>
            {pending.length === 0 ? (
              <EmptyState title="No pending accounts" description="New sign-ups awaiting activation appear here." />
            ) : (
              <ul className="divide-y divide-line">
                {pending.slice(0, 4).map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-ink">{u.fullName}</div>
                      <div className="truncate font-mono text-[11px] text-ink-3">{u.email}</div>
                    </div>
                    <Link to="/admin/users?tab=pending" className="shrink-0 text-[13px] font-medium text-accent hover:underline">
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={cls.card}>
            <div className={cls.cardHead}>
              <h2 className={cls.cardTitle}>Recent activities</h2>
              <Link to="/admin/audit-logs" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                Audit log <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <EmptyState title="No activity in this range" description="Sign-ins, approvals, policy changes and runs appear here." />
            ) : (
              <ul className="divide-y divide-line">
                {recentActivity.map((l) => (
                  <li key={l.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[13px] font-medium text-ink">{humanize(l.action)}</span>
                      <span className="shrink-0 font-mono text-[11px] text-ink-4">{formatTime(l.createdAt)}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-ink-3">{l.actorEmail}</div>
                    <div className="mt-0.5 truncate text-[12px] text-ink-3">{l.newValue || l.entityId}</div>
                  </li>
                ))}
              </ul>
            )}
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
