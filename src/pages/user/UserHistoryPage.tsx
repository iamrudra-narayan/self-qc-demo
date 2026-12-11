import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { RunRatio } from '../../components/ui/RunRatio';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDateTime } from '../../lib/format';
import type { QcRunStatus } from '../../types';

type StatusFilter = 'ALL' | 'COMPLETED' | 'IN_FLIGHT' | 'FAILED' | 'CANCELLED';

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'IN_FLIGHT', label: 'In progress' },
  { key: 'FAILED', label: 'Failed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

const matchesStatus = (status: QcRunStatus, filter: StatusFilter) => {
  if (filter === 'ALL') return true;
  if (filter === 'IN_FLIGHT') return status === 'QUEUED' || status === 'PROCESSING';
  return status === filter;
};

interface UserHistoryPageProps {
  projectId?: string;
  embedded?: boolean;
  onStartNewRun?: () => void;
}

export const UserHistoryPage: React.FC<UserHistoryPageProps> = ({
  projectId,
  embedded = false,
  onStartNewRun,
}) => {
  const { qcRuns, currentUser } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const myRuns = useMemo(
    () => qcRuns.filter((r) => r.userId === currentUser.id && (!projectId || r.projectId === projectId)),
    [qcRuns, currentUser.id, projectId]
  );

  const rows = useMemo(
    () =>
      myRuns.filter((r) => {
        const q = query.trim().toLowerCase();
        const matchesQuery = !q || r.id.toLowerCase().includes(q) || r.checklistName.toLowerCase().includes(q);
        return matchesQuery && matchesStatus(r.status, status) && matchesDateFilter(r.createdAt, dateFilter);
      }),
    [myRuns, query, status, dateFilter]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div>
      {!embedded && (
        <PageHeader
          breadcrumb="Workspace"
          title="Run history"
          description="Every run you started, with results and report access."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <DateRangeFilter
                value={dateFilter}
                onChange={(next) => {
                  setDateFilter(next);
                  setPage(1);
                }}
              />
              <Link to="/app/projects" className={cls.btnPrimary}>
                <Plus className="h-4 w-4" /> New QC run
              </Link>
            </div>
          }
        />
      )}

      <section className={cls.card}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setStatus(f.key);
                  setPage(1);
                }}
                aria-pressed={status === f.key}
                className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition ${
                  status === f.key ? 'bg-accent-soft text-accent' : 'text-ink-3 hover:bg-canvas hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {embedded && (
              <DateRangeFilter
                value={dateFilter}
                onChange={(next) => {
                  setDateFilter(next);
                  setPage(1);
                }}
              />
            )}
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search run or checklist"
                aria-label="Search runs"
                className={`${cls.input} pl-8`}
              />
            </div>
          </div>
        </div>

        {myRuns.length === 0 ? (
          <EmptyState
            title="No runs yet"
            description="Your completed and in-progress runs for this project will appear here."
            action={
              onStartNewRun ? (
                <button type="button" onClick={onStartNewRun} className={cls.btnPrimary}>
                  Start a QC run
                </button>
              ) : (
                <Link to="/app/projects" className={cls.btnPrimary}>
                  Open projects
                </Link>
              )
            }
          />
        ) : rows.length === 0 ? (
          <EmptyState title="No runs match these filters" description="Clear the search, status or date range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Run</th>
                  <th className={cls.th}>Checklist</th>
                  <th className={cls.th}>Drawings</th>
                  <th className={cls.th}>Results</th>
                  <th className={cls.th}>Status</th>
                  <th className={cls.th}>Started</th>
                  <th className={`${cls.th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((r) => {
                  const reportReady = r.status === 'COMPLETED';
                  return (
                    <tr key={r.id} className="transition hover:bg-canvas/50">
                      <td className={`${cls.td} font-mono text-[12px] font-medium text-ink`}>{r.id}</td>
                      <td className={`${cls.td} max-w-[220px]`}>
                        <div className="truncate font-medium text-ink">{r.checklistName}</div>
                        <div className="font-mono text-[11px] text-ink-4">v{r.checklistVersion}</div>
                      </td>
                      <td className={`${cls.td} text-ink-3`}>
                        <span className="inline-flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          {r.files.length}
                        </span>
                      </td>
                      <td className={cls.td}>
                        {r.status === 'COMPLETED' ? <RunRatio summary={r.summary} /> : <span className="text-ink-4">—</span>}
                      </td>
                      <td className={cls.td}>
                        <StatusPill value={r.status} />
                      </td>
                      <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDateTime(r.createdAt)}</td>
                      <td className={`${cls.td} whitespace-nowrap text-right`}>
                        <Link to={`/app/results/${r.id}`} className="font-medium text-accent hover:underline">
                          Open
                        </Link>
                        <span className="mx-2 text-line-strong">|</span>
                        {reportReady ? (
                          <Link to={`/app/results/${r.id}?report=1`} className="font-medium text-accent hover:underline">
                            Report
                          </Link>
                        ) : (
                          <span
                            className="cursor-not-allowed font-medium text-ink-4"
                            title="Reports are available for completed runs only"
                          >
                            Report
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>
    </div>
  );
};
