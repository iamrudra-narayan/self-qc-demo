import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { SlideOver } from '../../components/ui/SlideOver';
import { Field } from '../../components/ui/Field';
import { Tabs } from '../../components/ui/Tabs';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDateTime } from '../../lib/format';
import type { Role, User, UserPermissionsOverride, UserStatus } from '../../types';

type Tab = 'pending' | 'all';
const STATUSES: UserStatus[] = ['PENDING_EMAIL', 'PENDING_APPROVAL', 'ACTIVE', 'REJECTED', 'SUSPENDED'];

export const AdminUsersPage: React.FC = () => {
  const { users, currentUser, getEffectivePolicy, addAuditLog, notify } = useApp();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'all' ? 'all' : 'pending');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewUserId, setViewUserId] = useState<string | null>(null);
  const [manageId, setManageId] = useState<string | null>(null);

  const pending = users.filter((u) => u.status === 'PENDING_EMAIL' || u.status === 'PENDING_APPROVAL');
  const pool = tab === 'pending' ? pending : users;
  const q = query.trim().toLowerCase();
  const rows = pool.filter((u) => {
    const matchQuery =
      !q ||
      u.email.includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.companyName.toLowerCase().includes(q) ||
      u.domain.toLowerCase().includes(q);
    const matchStatus = tab === 'pending' || statusFilter === 'ALL' || u.status === statusFilter;
    return matchQuery && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const switchTab = (next: Tab) => {
    setTab(next);
    setPage(1);
  };

  const exportCsv = () => {
    const header = ['Name', 'Email', 'Domain', 'Company', 'Role', 'Status', 'Total runs', 'Created'];
    const lines = rows.map((u) =>
      [u.fullName, u.email, u.domain, u.companyName, u.role, u.status, String(u.runCount), u.createdAt]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addAuditLog('USERS_EXPORTED', 'users', tab, undefined, `${rows.length} rows`);
    notify('success', `Exported ${rows.length} users to CSV.`);
  };

  const viewUser = users.find((u) => u.id === viewUserId) ?? null;
  const manageUser = users.find((u) => u.id === manageId) ?? null;

  return (
    <div>
      <PageHeader
        breadcrumb="Access"
        title="Users & Access"
        description="Monitor pending email activations, manage active users, roles and per-user quota overrides."
        actions={
          <button type="button" className={cls.btnSecondary} onClick={exportCsv} disabled={rows.length === 0}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        }
      />

      <section className={cls.card}>
        <div className="border-b border-line px-5 pt-2">
          <Tabs
            label="User lists"
            value={tab}
            onChange={switchTab}
            items={[
              { key: 'pending', label: 'Pending activation', count: pending.length },
              { key: 'all', label: 'All users', count: users.length },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <div className="relative w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, company or domain"
              aria-label="Search users"
              className={`${cls.input} pl-8`}
            />
          </div>
          {tab === 'all' && (
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | UserStatus);
                setPage(1);
              }}
              className={`${cls.select} w-56`}
            >
              <option value="ALL">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title={tab === 'pending' ? 'No accounts pending activation' : 'No users match these filters'}
            description={
              tab === 'pending'
                ? 'Users who have not yet activated via their email link appear here.'
                : 'Try a different search or status.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>User</th>
                  <th className={cls.th}>Domain</th>
                  {tab === 'pending' ? (
                    <>
                      <th className={cls.th}>Company</th>
                      <th className={cls.th}>Status</th>
                      <th className={cls.th}>Signed up</th>
                      <th className={`${cls.th} text-right`}>Details</th>
                    </>
                  ) : (
                    <>
                      <th className={cls.th}>Role</th>
                      <th className={cls.th}>Status</th>
                      <th className={cls.th}>Today</th>
                      <th className={cls.th}>Last sign-in</th>
                      <th className={`${cls.th} text-right`}>Manage</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((u) => {
                  const policy = getEffectivePolicy(u.domain, u.overrides);
                  return (
                    <tr key={u.id} className="hover:bg-canvas/50">
                      <td className={cls.td}>
                        <div className="font-medium text-ink">{u.fullName}</div>
                        <div className="font-mono text-[11px] text-ink-3">{u.email}</div>
                      </td>
                      <td className={`${cls.td} font-mono text-[12px]`}>{u.domain}</td>
                      {tab === 'pending' ? (
                        <>
                          <td className={cls.td}>{u.companyName}</td>
                          <td className={cls.td}>
                            <StatusPill value={u.status} />
                          </td>
                          <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDateTime(u.createdAt)}</td>
                          <td className={`${cls.td} whitespace-nowrap text-right`}>
                            <button
                              type="button"
                              onClick={() => setViewUserId(u.id)}
                              className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                            >
                              <Eye className="h-3.5 w-3.5" /> View
                            </button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className={cls.td}>
                            <StatusPill value={u.role} label={u.role === 'SUPER_ADMIN' ? 'Super Admin' : 'User'} />
                          </td>
                          <td className={cls.td}>
                            <StatusPill value={u.status} />
                          </td>
                          <td className={`${cls.td} font-mono text-[12px] tabular-nums`}>
                            {policy.unlimitedRuns ? (
                              <span className="text-ink-3">Unlimited</span>
                            ) : (
                              <>
                                {u.usage.dailyUsed}
                                <span className="text-ink-4"> / {policy.dailyLimit}</span>
                              </>
                            )}
                          </td>
                          <td className={`${cls.td} whitespace-nowrap text-ink-3`}>
                            {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}
                          </td>
                          <td className={`${cls.td} text-right`}>
                            <button
                              type="button"
                              onClick={() => setManageId(u.id)}
                              disabled={u.id === currentUser.id}
                              className="text-[13px] font-medium text-accent hover:underline disabled:text-ink-4 disabled:no-underline"
                            >
                              Manage
                            </button>
                          </td>
                        </>
                      )}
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

      {/* View-only details panel for Pending users (self-activated via email link) */}
      <SlideOver
        open={viewUser !== null}
        onClose={() => setViewUserId(null)}
        title={viewUser?.fullName ?? ''}
        description={viewUser?.email}
        footer={
          <button type="button" className={cls.btnSecondary} onClick={() => setViewUserId(null)}>
            Close
          </button>
        }
      >
        {viewUser && (
          <div className="space-y-5">
            <div className="rounded-md border border-line bg-canvas/50 px-4 py-3 text-[12px] leading-5 text-ink-2">
              An activation email link has been sent to <span className="font-mono font-medium text-ink">{viewUser.email}</span>. Once the user verifies their email, their account activates automatically.
            </div>
            <dl className="divide-y divide-line rounded-md border border-line bg-white text-[13px]">
              <DetailRow label="Full name" value={viewUser.fullName} />
              <DetailRow label="Work email" value={viewUser.email} mono />
              <DetailRow label="Domain" value={viewUser.domain} mono />
              <DetailRow label="Company" value={viewUser.companyName} />
              <DetailRow label="Designation" value={viewUser.designation || '—'} />
              <DetailRow label="Phone" value={viewUser.phone || '—'} />
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-3">Status</dt>
                <dd>
                  <StatusPill value={viewUser.status} />
                </dd>
              </div>
              <DetailRow label="Signed up" value={formatDateTime(viewUser.createdAt)} />
              <DetailRow
                label="Email verified"
                value={viewUser.emailVerifiedAt ? formatDateTime(viewUser.emailVerifiedAt) : 'Not yet verified'}
              />
            </dl>
          </div>
        )}
      </SlideOver>

      <SlideOver
        open={manageUser !== null}
        onClose={() => setManageId(null)}
        title={manageUser?.fullName ?? ''}
        description={manageUser?.email}
        footer={
          manageUser ? (
            <ManageFooter
              user={manageUser}
              onDone={() => setManageId(null)}
            />
          ) : undefined
        }
      >
        {manageUser && <ManagePanel key={manageUser.id} user={manageUser} />}
      </SlideOver>
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({ label, value, mono }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <dt className="text-ink-3">{label}</dt>
    <dd className={`text-right font-medium text-ink ${mono ? 'font-mono text-[12px]' : ''}`}>{value}</dd>
  </div>
);

const ManageFooter: React.FC<{ user: User; onDone: () => void }> = ({ user, onDone }) => {
  const { updateUserStatus } = useApp();
  if (user.status === 'ACTIVE' || user.status === 'SUSPENDED') {
    const suspended = user.status === 'SUSPENDED';
    return (
      <>
        <button
          type="button"
          className={suspended ? cls.btnPrimary : cls.btnDanger}
          onClick={() => {
            updateUserStatus(user.id, suspended ? 'ACTIVE' : 'SUSPENDED');
            onDone();
          }}
        >
          {suspended ? 'Reactivate account' : 'Suspend account'}
        </button>
        <button type="submit" className={cls.btnSecondary} form="user-manage-form">
          Save changes
        </button>
      </>
    );
  }
  return (
    <button type="button" className={cls.btnSecondary} onClick={onDone}>
      Close
    </button>
  );
};

const ManagePanel: React.FC<{ user: User }> = ({ user }) => {
  const { getEffectivePolicy, updateUserRoleAndOverrides } = useApp();
  const initial = user.overrides ?? {};
  const [role, setRole] = useState<Role>(user.role);
  const [daily, setDaily] = useState(initial.customDailyLimit?.toString() ?? '');
  const [weekly, setWeekly] = useState(initial.customWeeklyLimit?.toString() ?? '');
  const [monthly, setMonthly] = useState(initial.customMonthlyLimit?.toString() ?? '');
  const [files, setFiles] = useState(initial.customMaxFiles?.toString() ?? '');
  const [checklistRight, setChecklistRight] = useState<'inherit' | 'allow' | 'deny'>(
    initial.canCreateChecklistOverride === true ? 'allow' : initial.canCreateChecklistOverride === false ? 'deny' : 'inherit'
  );
  const [error, setError] = useState<string | null>(null);

  const toNum = (v: string) => (v.trim() === '' ? null : Number(v));
  const overrides: UserPermissionsOverride = {
    customDailyLimit: toNum(daily),
    customWeeklyLimit: toNum(weekly),
    customMonthlyLimit: toNum(monthly),
    customMaxFiles: toNum(files),
    canCreateChecklistOverride: checklistRight === 'inherit' ? null : checklistRight === 'allow',
  };
  const preview = getEffectivePolicy(user.domain, overrides);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = [overrides.customDailyLimit, overrides.customWeeklyLimit, overrides.customMonthlyLimit, overrides.customMaxFiles];
    if (nums.some((n) => n !== null && (!Number.isFinite(n) || (n as number) < 0))) {
      setError('Limits must be zero or a positive number. Leave a field empty to inherit the domain value.');
      return;
    }
    setError(null);
    updateUserRoleAndOverrides(user.id, role, overrides);
  };

  return (
    <form id="user-manage-form" onSubmit={save} className="space-y-6">
      <dl className="grid grid-cols-2 gap-4 rounded-md border border-line bg-canvas/50 p-4 text-[12px]">
        <div>
          <dt className="text-ink-3">Domain</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">{user.domain}</dd>
        </div>
        <div>
          <dt className="text-ink-3">Company</dt>
          <dd className="mt-0.5 font-medium text-ink">{user.companyName}</dd>
        </div>
        <div>
          <dt className="text-ink-3">Status</dt>
          <dd className="mt-1">
            <StatusPill value={user.status} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-3">Total runs</dt>
          <dd className="mt-0.5 font-mono font-medium text-ink">{user.runCount}</dd>
        </div>
      </dl>

      <Field label="Role" htmlFor="u-role" hint="Super Admins can access the admin console and manage policies.">
        <select id="u-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={cls.select}>
          <option value="USER">User</option>
          <option value="SUPER_ADMIN">Super Admin</option>
        </select>
      </Field>

      <div>
        <h3 className="text-[13px] font-semibold text-ink">Quota overrides</h3>
        <p className="mt-0.5 text-[12px] text-ink-3">Leave a field empty to inherit the domain value.</p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Field label="Runs per day" htmlFor="o-daily">
            <input id="o-daily" type="number" min={0} inputMode="numeric" value={daily} onChange={(e) => setDaily(e.target.value)} className={cls.input} />
          </Field>
          <Field label="Runs per week" htmlFor="o-weekly">
            <input id="o-weekly" type="number" min={0} inputMode="numeric" value={weekly} onChange={(e) => setWeekly(e.target.value)} className={cls.input} />
          </Field>
          <Field label="Runs per month" htmlFor="o-monthly">
            <input id="o-monthly" type="number" min={0} inputMode="numeric" value={monthly} onChange={(e) => setMonthly(e.target.value)} className={cls.input} />
          </Field>
          <Field label="PDFs per run" htmlFor="o-files">
            <input id="o-files" type="number" min={0} inputMode="numeric" value={files} onChange={(e) => setFiles(e.target.value)} className={cls.input} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Create projects & checklists" htmlFor="o-checklist">
            <select
              id="o-checklist"
              value={checklistRight}
              onChange={(e) => setChecklistRight(e.target.value as 'inherit' | 'allow' | 'deny')}
              className={cls.select}
            >
              <option value="inherit">Inherit from domain</option>
              <option value="allow">Always allow</option>
              <option value="deny">Always deny</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="rounded-md border border-accent/20 bg-accent-soft/60 p-4">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-accent">Effective policy preview</div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
          <PreviewRow label="Daily" value={preview.unlimitedRuns ? 'Unlimited' : `${preview.dailyLimit} runs`} />
          <PreviewRow label="Weekly" value={preview.unlimitedRuns ? 'Unlimited' : `${preview.weeklyLimit} runs`} />
          <PreviewRow label="Monthly" value={preview.unlimitedRuns ? 'Unlimited' : `${preview.monthlyLimit} runs`} />
          <PreviewRow label="PDFs per run" value={`${preview.maxFilesPerRun}`} />
          <PreviewRow label="Create projects" value={preview.canCreateChecklist ? 'Yes' : 'No'} />
          <PreviewRow label="Domain access" value={preview.blocked ? 'Blocked' : 'Allowed'} />
        </dl>
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-fail">
          {error}
        </p>
      )}
    </form>
  );
};

const PreviewRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3">
    <dt className="text-ink-3">{label}</dt>
    <dd className="font-mono font-medium text-ink">{value}</dd>
  </div>
);
