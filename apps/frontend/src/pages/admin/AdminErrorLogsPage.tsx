import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { SlideOver } from '../../components/ui/SlideOver';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDateTime } from '../../lib/format';
import type { ErrorLog, ErrorSeverity, ErrorSource } from '../../types';

const SEVERITIES: ErrorSeverity[] = ['CRITICAL', 'ERROR', 'WARNING'];
const SOURCES: ErrorSource[] = ['QC_ENGINE', 'UPLOAD', 'AUTH', 'API', 'SYSTEM'];

const SOURCE_LABEL: Record<ErrorSource, string> = {
  QC_ENGINE: 'QC Engine',
  UPLOAD: 'Upload',
  AUTH: 'Auth',
  API: 'API',
  SYSTEM: 'System',
};

export const AdminErrorLogsPage: React.FC = () => {
  const { errorLogs, addAuditLog, notify } = useApp();
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState<'ALL' | ErrorSeverity>('ALL');
  const [source, setSource] = useState<'ALL' | ErrorSource>('ALL');
  const [domain, setDomain] = useState('ALL');
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<ErrorLog | null>(null);

  const domains = useMemo(
    () => Array.from(new Set(errorLogs.map((e) => e.domain).filter(Boolean) as string[])).sort(),
    [errorLogs]
  );

  const dateScoped = useMemo(
    () => errorLogs.filter((e) => matchesDateFilter(e.createdAt, dateFilter)),
    [errorLogs, dateFilter]
  );

  const q = query.trim().toLowerCase();
  const rows = useMemo(
    () =>
      dateScoped
        .filter((e) => {
          const matchQuery =
            !q ||
            e.code.toLowerCase().includes(q) ||
            e.message.toLowerCase().includes(q) ||
            (e.actorEmail ?? '').toLowerCase().includes(q) ||
            (e.entityId ?? '').toLowerCase().includes(q) ||
            (e.endpoint ?? '').toLowerCase().includes(q);
          return (
            matchQuery &&
            (severity === 'ALL' || e.severity === severity) &&
            (source === 'ALL' || e.source === source) &&
            (domain === 'ALL' || e.domain === domain)
          );
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [dateScoped, q, severity, source, domain]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const criticalCount = dateScoped.filter((e) => e.severity === 'CRITICAL').length;
  const errorCount = dateScoped.filter((e) => e.severity === 'ERROR').length;
  const warningCount = dateScoped.filter((e) => e.severity === 'WARNING').length;

  const exportCsv = () => {
    const header = ['Time', 'Severity', 'Source', 'Code', 'Message', 'User', 'Domain', 'Endpoint', 'Entity', 'IP'];
    const lines = rows.map((e) =>
      [
        e.createdAt,
        e.severity,
        e.source,
        e.code,
        e.message,
        e.actorEmail ?? '',
        e.domain ?? '',
        e.endpoint ?? '',
        e.entityId ?? '',
        e.ip,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `error-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog('ERROR_LOG_EXPORTED', 'error_logs', 'csv', undefined, `${rows.length} rows`);
    notify('success', `Exported ${rows.length} error entries.`);
  };

  return (
    <div>
      <PageHeader
        breadcrumb="Monitoring"
        title="Error log"
        description="System, engine, upload and authentication errors across all users and domains."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeFilter
              value={dateFilter}
              onChange={(next) => {
                setDateFilter(next);
                setPage(1);
              }}
            />
            <button type="button" className={cls.btnSecondary} onClick={exportCsv} disabled={rows.length === 0}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Errors in range" value={dateScoped.length} sub={`${errorLogs.length} total all time`} />
        <Stat label="Critical" value={criticalCount} tone={criticalCount > 0 ? 'text-fail' : undefined} />
        <Stat label="Errors" value={errorCount} tone={errorCount > 0 ? 'text-fail' : undefined} />
        <Stat label="Warnings" value={warningCount} tone={warningCount > 0 ? 'text-flag' : undefined} />
      </div>

      <section className={cls.card}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <div className="relative w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search code, message, user or endpoint"
              aria-label="Search error log"
              className={`${cls.input} pl-8`}
            />
          </div>
          <select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value as 'ALL' | ErrorSeverity);
              setPage(1);
            }}
            className={`${cls.select} w-40`}
          >
            <option value="ALL">All severities</option>
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by source"
            value={source}
            onChange={(e) => {
              setSource(e.target.value as 'ALL' | ErrorSource);
              setPage(1);
            }}
            className={`${cls.select} w-40`}
          >
            <option value="ALL">All sources</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by domain"
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              setPage(1);
            }}
            className={`${cls.select} w-44`}
          >
            <option value="ALL">All domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No errors match these filters" description="Clear the filters or widen the date range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Time</th>
                  <th className={cls.th}>Severity</th>
                  <th className={cls.th}>Code & Source</th>
                  <th className={cls.th}>Message</th>
                  <th className={cls.th}>User / Domain</th>
                  <th className={`${cls.th} text-right`}>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((e) => (
                  <tr key={e.id} className="align-top hover:bg-canvas/50">
                    <td className={`${cls.td} whitespace-nowrap font-mono text-[12px] text-ink-3`}>{formatDateTime(e.createdAt)}</td>
                    <td className={cls.td}>
                      <StatusPill value={e.severity} />
                    </td>
                    <td className={cls.td}>
                      <div className="font-mono text-[12px] font-medium text-ink">{e.code}</div>
                      <div className="text-[11px] text-ink-3">{SOURCE_LABEL[e.source]}</div>
                    </td>
                    <td className={`${cls.td} max-w-[360px]`}>
                      <div className="text-[13px] text-ink">{e.message}</div>
                      {e.endpoint && <div className="mt-0.5 font-mono text-[11px] text-ink-4">{e.endpoint}</div>}
                    </td>
                    <td className={cls.td}>
                      <div className="font-mono text-[12px] text-ink-2">{e.actorEmail ?? 'System'}</div>
                      {e.domain && <div className="text-[11px] text-ink-3">{e.domain}</div>}
                    </td>
                    <td className={`${cls.td} text-right`}>
                      <button type="button" onClick={() => setSelected(e)} className="text-[13px] font-medium text-accent hover:underline">
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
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

      <SlideOver
        open={selected !== null}
        onClose={() => setSelected(null)}
        width="lg"
        title={selected?.code ?? ''}
        description={selected ? `${SOURCE_LABEL[selected.source]} · ${formatDateTime(selected.createdAt)}` : undefined}
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <StatusPill value={selected.severity} />
              <span className="font-mono text-[12px] text-ink-3">{selected.id}</span>
            </div>

            <div className="rounded-md border border-fail/25 bg-fail-soft/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fail">Error message</div>
              <p className="mt-1 text-[13px] font-medium text-ink">{selected.message}</p>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Diagnostic details</div>
              <pre className="whitespace-pre-wrap rounded-md border border-line bg-canvas p-4 font-mono text-[12px] leading-5 text-ink-2">
                {selected.details}
              </pre>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-md border border-line bg-canvas/50 p-4 text-[13px]">
              <div>
                <dt className="text-[12px] text-ink-3">User</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{selected.actorEmail ?? 'System'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Domain</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{selected.domain ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Endpoint</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{selected.endpoint ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Entity / Run ID</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{selected.entityId ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Client IP</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{selected.ip}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Timestamp</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-ink">{formatDateTime(selected.createdAt)}</dd>
              </div>
            </dl>
          </div>
        )}
      </SlideOver>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: number | string; sub?: string; tone?: string }> = ({ label, value, sub, tone }) => (
  <div className={`${cls.card} p-5`}>
    <div className="text-[12px] font-medium text-ink-3">{label}</div>
    <div className={`mt-2 font-mono text-[26px] font-semibold tabular-nums ${tone ?? 'text-ink'}`}>{value}</div>
    {sub && <div className="mt-1 text-[12px] text-ink-3">{sub}</div>}
  </div>
);
