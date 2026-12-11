import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDateTime, humanize } from '../../lib/format';
import type { Role } from '../../types';

export const AdminAuditLogsPage: React.FC = () => {
  const { auditLogs, addAuditLog, notify } = useApp();
  const [query, setQuery] = useState('');
  const [entity, setEntity] = useState('ALL');
  const [role, setRole] = useState<'ALL' | Role>('ALL');
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const entities = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.entity))).sort(), [auditLogs]);
  const q = query.trim().toLowerCase();

  const rows = useMemo(
    () =>
      auditLogs
        .filter((l) => {
          const matchQuery =
            !q ||
            l.actorEmail.toLowerCase().includes(q) ||
            l.action.toLowerCase().includes(q) ||
            l.entityId.toLowerCase().includes(q) ||
            (l.newValue ?? '').toLowerCase().includes(q);
          return (
            matchQuery &&
            (entity === 'ALL' || l.entity === entity) &&
            (role === 'ALL' || l.actorRole === role) &&
            matchesDateFilter(l.createdAt, dateFilter)
          );
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [auditLogs, q, entity, role, dateFilter]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCsv = () => {
    const header = ['Time', 'Actor', 'Role', 'Action', 'Entity', 'Entity ID', 'Old value', 'New value', 'IP'];
    const lines = rows.map((l) =>
      [l.createdAt, l.actorEmail, l.actorRole, l.action, l.entity, l.entityId, l.oldValue ?? '', l.newValue ?? '', l.ip]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog('AUDIT_LOG_EXPORTED', 'audit_logs', 'csv', undefined, `${rows.length} rows`);
    notify('success', `Exported ${rows.length} audit entries.`);
  };

  return (
    <div>
      <PageHeader
        breadcrumb="Monitoring"
        title="Audit log"
        description="Append-only record of every sign-in, approval, policy change and run. Kept for compliance."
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
              placeholder="Search actor, action or value"
              aria-label="Search audit log"
              className={`${cls.input} pl-8`}
            />
          </div>
          <select
            aria-label="Filter by entity"
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value);
              setPage(1);
            }}
            className={`${cls.select} w-48`}
          >
            <option value="ALL">All entities</option>
            {entities.map((en) => (
              <option key={en} value={en}>
                {en}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by actor role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as 'ALL' | Role);
              setPage(1);
            }}
            className={`${cls.select} w-44`}
          >
            <option value="ALL">All roles</option>
            <option value="SUPER_ADMIN">Super Admin</option>
            <option value="USER">User</option>
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No audit entries match" description="Clear the filters or widen the date range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Time</th>
                  <th className={cls.th}>Actor</th>
                  <th className={cls.th}>Action</th>
                  <th className={cls.th}>Entity</th>
                  <th className={cls.th}>Change</th>
                  <th className={cls.th}>IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((l) => (
                  <tr key={l.id} className="align-top hover:bg-canvas/50">
                    <td className={`${cls.td} whitespace-nowrap font-mono text-[12px] text-ink-3`}>{formatDateTime(l.createdAt)}</td>
                    <td className={cls.td}>
                      <div className="font-mono text-[12px] text-ink">{l.actorEmail}</div>
                      <div className="mt-1">
                        <StatusPill value={l.actorRole} label={l.actorRole === 'SUPER_ADMIN' ? 'Super Admin' : 'User'} />
                      </div>
                    </td>
                    <td className={cls.td}>
                      <div className="font-medium text-ink">{humanize(l.action)}</div>
                      <div className="font-mono text-[11px] text-ink-4">{l.action}</div>
                    </td>
                    <td className={cls.td}>
                      <div className="text-[12px] text-ink-2">{l.entity}</div>
                      <div className="max-w-[200px] truncate font-mono text-[11px] text-ink-3" title={l.entityId}>
                        {l.entityId}
                      </div>
                    </td>
                    <td className={`${cls.td} max-w-[340px]`}>
                      {l.oldValue && l.newValue ? (
                        <div className="font-mono text-[12px] leading-5">
                          <span className="text-ink-4 line-through">{l.oldValue}</span>
                          <span className="mx-1.5 text-ink-4">→</span>
                          <span className="text-ink">{l.newValue}</span>
                        </div>
                      ) : (
                        <span className="font-mono text-[12px] text-ink-2">{l.newValue ?? l.oldValue ?? '—'}</span>
                      )}
                    </td>
                    <td className={`${cls.td} whitespace-nowrap font-mono text-[12px] text-ink-3`}>{l.ip}</td>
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
    </div>
  );
};
