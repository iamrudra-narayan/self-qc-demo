import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { QuotaMeter } from '../../components/ui/QuotaMeter';
import { StatusPill } from '../../components/ui/StatusPill';
import { RunRatio } from '../../components/ui/RunRatio';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { cls } from '../../components/ui/styles';
import { firstName, formatDate, formatTime, humanize, resetLabel } from '../../lib/format';

export const UserDashboard: React.FC = () => {
  const { currentUser, getEffectivePolicy, qcRuns, auditLogs } = useApp();
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);

  const policy = getEffectivePolicy(currentUser.domain, currentUser.overrides);
  const myRuns = useMemo(
    () => qcRuns.filter((r) => r.userId === currentUser.id && matchesDateFilter(r.createdAt, dateFilter)),
    [qcRuns, currentUser.id, dateFilter]
  );
  const myActivity = useMemo(
    () => auditLogs.filter((l) => l.actorEmail === currentUser.email && matchesDateFilter(l.createdAt, dateFilter)).slice(0, 6),
    [auditLogs, currentUser.email, dateFilter]
  );
  const { usage } = currentUser;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${firstName(currentUser.fullName)}`}
        description={`Signed in as ${currentUser.email}. Your domain ${currentUser.domain} allows up to ${policy.maxFilesPerRun} PDFs per run.`}
        actions={
          <Link to="/app/projects" className={cls.btnPrimary}>
            <Plus className="h-4 w-4" />
            Open projects
          </Link>
        }
      />

      {/* Block 1: Live account quota (always current period, independent of date filter) */}
      <section className={`${cls.card} mb-7`}>
        <div className={cls.cardHead}>
          <div>
            <h2 className={cls.cardTitle}>Run quota</h2>
            <p className="mt-0.5 text-[12px] text-ink-3">Live usage against your current domain limits.</p>
          </div>
          {policy.unlimitedRuns && <StatusPill value="UNLIMITED" />}
        </div>
        {policy.unlimitedRuns ? (
          <div className="px-5 py-4 text-[13px] text-ink-3">
            Your domain has no run limits. You have completed <span className="font-mono font-medium text-ink">{currentUser.runCount}</span> runs so far.
          </div>
        ) : (
          <div className="grid gap-6 px-5 py-4 md:grid-cols-3 md:divide-x md:divide-line">
            <div className="md:pr-6">
              <QuotaMeter label="Today" used={usage.dailyUsed} limit={policy.dailyLimit} resetText={resetLabel('day')} />
            </div>
            <div className="md:px-6">
              <QuotaMeter label="This week" used={usage.weeklyUsed} limit={policy.weeklyLimit} resetText={resetLabel('week')} />
            </div>
            <div className="md:pl-6">
              <QuotaMeter label="This month" used={usage.monthlyUsed} limit={policy.monthlyLimit} resetText={resetLabel('month')} />
            </div>
          </div>
        )}
      </section>

      {/* Block 2: Date-scoped Runs & Activity */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">Runs & activity</h2>
          <p className="text-[12px] text-ink-3">
            Showing <span className="font-mono text-ink-2">{myRuns.length}</span> run{myRuns.length === 1 ? '' : 's'} in selected period
          </p>
        </div>
        <DateRangeFilter value={dateFilter} onChange={setDateFilter} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className={`${cls.card} min-w-0`}>
          <div className={cls.cardHead}>
            <h3 className={cls.cardTitle}>Recent runs</h3>
            <Link to="/app/projects" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
              View projects <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {myRuns.length === 0 ? (
            <EmptyState
              title={dateFilter.preset === 'ALL' ? 'No runs yet' : 'No runs in this date range'}
              description={
                dateFilter.preset === 'ALL'
                  ? 'Start a run to check your first drawing against a checklist.'
                  : 'Try another date range to see earlier runs.'
              }
              action={
                dateFilter.preset === 'ALL' ? (
                  <Link to="/app/projects" className={cls.btnPrimary}>
                    Open projects
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-line bg-canvas/50">
                  <tr>
                    <th className={cls.th}>Run</th>
                    <th className={cls.th}>Checklist</th>
                    <th className={cls.th}>Results</th>
                    <th className={cls.th}>Status</th>
                    <th className={cls.th}>Date</th>
                    <th className={cls.th} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {myRuns.slice(0, 6).map((r) => (
                    <tr key={r.id} className="transition hover:bg-canvas/50">
                      <td className={`${cls.td} font-mono text-[12px] font-medium text-ink`}>{r.id}</td>
                      <td className={`${cls.td} max-w-[240px] truncate`}>{r.checklistName}</td>
                      <td className={cls.td}>
                        <RunRatio summary={r.summary} />
                      </td>
                      <td className={cls.td}>
                        <StatusPill value={r.status} />
                      </td>
                      <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDate(r.createdAt)}</td>
                      <td className={`${cls.td} text-right`}>
                        <Link to={`/app/results/${r.id}`} className="font-medium text-accent hover:underline">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={`${cls.card} self-start`}>
          <div className={cls.cardHead}>
            <h3 className={cls.cardTitle}>Activity</h3>
          </div>
          {myActivity.length === 0 ? (
            <EmptyState
              title="No activity in this range"
              description="Sign-ins, runs and report downloads appear here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {myActivity.map((l) => (
                <li key={l.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[13px] font-medium text-ink">{humanize(l.action)}</span>
                    <span className="shrink-0 font-mono text-[11px] text-ink-4">{formatTime(l.createdAt)}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[12px] text-ink-3">{l.newValue || l.entityId}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
