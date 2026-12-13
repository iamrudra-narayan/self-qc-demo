import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info, Pencil, Plus, RotateCcw, Trash2, TriangleAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { SlideOver } from '../../components/ui/SlideOver';
import { Field } from '../../components/ui/Field';
import { Tabs } from '../../components/ui/Tabs';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDate } from '../../lib/format';
import type { DomainSetting, PlatformSettings } from '../../types';

type Tab = 'domains' | 'standard' | 'exceptions' | 'platform';
type DomainInput = Parameters<ReturnType<typeof useApp>['saveDomain']>[0];

/* ------------------------------------------------------------------ */
/* Domain policy form                                                  */
/* ------------------------------------------------------------------ */

type FieldKey =
  | 'status'
  | 'checklistCreationEnabled'
  | 'runMode'
  | 'dailyLimit'
  | 'weeklyLimit'
  | 'monthlyLimit'
  | 'maxFilesPerRun'
  | 'maxFileSizeMb'
  | 'maxUsers'
  | 'maxProjects'
  | 'maxChecklistsPerProject'
  | 'maxItemsPerChecklist';

type Kind = 'status' | 'bool' | 'mode' | 'number';

interface FieldSpec {
  key: FieldKey;
  label: string;
  hint: string;
  kind: Kind;
  unit?: string;
  min?: number;
}

const UNLIMITED_SENTINEL_KEYS: FieldKey[] = [
  'maxUsers',
  'maxProjects',
  'maxChecklistsPerProject',
  'maxItemsPerChecklist',
];

const UNLIMITED_CUSTOM_DEFAULTS: Partial<Record<FieldKey, string>> = {
  maxUsers: '10',
  maxProjects: '10',
  maxChecklistsPerProject: '10',
  maxItemsPerChecklist: '50',
};

const UNLIMITED_MESSAGES: Partial<Record<FieldKey, string>> = {
  maxUsers: 'No limit on accounts for this domain',
  maxProjects: 'No limit on domain projects',
  maxChecklistsPerProject: 'No limit on checklists per project',
  maxItemsPerChecklist: 'No limit on items per checklist',
};

const FIELDS: FieldSpec[] = [
  { key: 'status', label: 'Domain access', kind: 'status', hint: '' },
  { key: 'checklistCreationEnabled', label: 'Checklist creation', kind: 'bool', hint: '' },
  { key: 'maxUsers', label: 'Max users allowed', kind: 'number', unit: 'users', min: 0, hint: '' },
  { key: 'maxProjects', label: 'Max projects', kind: 'number', unit: 'projects', min: 0, hint: '' },
  {
    key: 'maxChecklistsPerProject',
    label: 'Max checklists / project',
    kind: 'number',
    unit: 'checklists',
    min: 0,
    hint: '',
  },
  {
    key: 'maxItemsPerChecklist',
    label: 'Max items / checklist',
    kind: 'number',
    unit: 'items',
    min: 0,
    hint: '',
  },
  { key: 'runMode', label: 'Run limits', kind: 'mode', hint: '' },
  { key: 'dailyLimit', label: 'Per day', kind: 'number', unit: 'runs', min: 0, hint: '' },
  { key: 'weeklyLimit', label: 'Per week', kind: 'number', unit: 'runs', min: 0, hint: '' },
  { key: 'monthlyLimit', label: 'Per month', kind: 'number', unit: 'runs', min: 0, hint: '' },
  { key: 'maxFilesPerRun', label: 'PDFs per run', kind: 'number', unit: 'files', min: 1, hint: '' },
  { key: 'maxFileSizeMb', label: 'Max file size', kind: 'number', unit: 'MB', min: 1, hint: '' },
];

type Raw = Record<FieldKey, string | boolean>;
type Inherit = Record<FieldKey, boolean>;

const toRaw = (v: string | number | boolean | null | undefined): string | boolean =>
  typeof v === 'boolean' ? v : v === null || v === undefined ? '' : String(v);

const formatValue = (spec: FieldSpec, value: string | number | boolean | null | undefined): string => {
  if (spec.kind === 'status') return value === 'BLOCKED' ? 'Blocked' : 'Allowed';
  if (spec.kind === 'bool') return value ? 'Yes' : 'No';
  if (spec.kind === 'mode') return value === 'UNLIMITED' ? 'Unlimited' : 'Limited';
  if (UNLIMITED_SENTINEL_KEYS.includes(spec.key) && Number(value) === -1) return 'Unlimited';
  return `${value ?? '—'} ${spec.unit ?? ''}`.trim();
};

const formatCap = (value: unknown) => (Number(value) === -1 ? '∞' : String(value ?? '—'));

const blankDomain = (): DomainSetting => ({
  id: '',
  domain: '',
  status: null,
  checklistCreationEnabled: null,
  runMode: null,
  dailyLimit: null,
  weeklyLimit: null,
  monthlyLimit: null,
  maxFilesPerRun: null,
  maxFileSizeMb: null,
  maxUsers: null,
  maxProjects: null,
  maxChecklistsPerProject: null,
  maxItemsPerChecklist: null,
  createdFrom: 'ADMIN',
  userCount: 0,
  runsThisMonth: 0,
  lastActivityAt: new Date().toISOString(),
});

interface DomainFormProps {
  formId: string;
  source: DomainSetting;
  standard: DomainSetting;
  isStandard?: boolean;
  onSaved: () => void;
}

const DomainForm: React.FC<DomainFormProps> = ({ formId, source, standard, isStandard = false, onSaved }) => {
  const { domains, saveDomain } = useApp();
  const isNew = !source.id;

  const [domainName, setDomainName] = useState(source.domain);
  const [raw, setRaw] = useState<Raw>(() => {
    const out = {} as Raw;
    FIELDS.forEach((f) => {
      out[f.key] = toRaw(source[f.key] ?? standard[f.key]);
    });
    return out;
  });
  const [inherit, setInherit] = useState<Inherit>(() => {
    const out = {} as Inherit;
    FIELDS.forEach((f) => {
      out[f.key] = !isStandard && source[f.key] === null;
    });
    return out;
  });
  const [errors, setErrors] = useState<Partial<Record<FieldKey | 'domain', string>>>({});

  const setValue = (key: FieldKey, value: string | boolean) => setRaw((prev) => ({ ...prev, [key]: value }));

  const setInheritFor = (key: FieldKey, on: boolean) => {
    setInherit((prev) => ({ ...prev, [key]: on }));
    if (!on) setRaw((prev) => ({ ...prev, [key]: toRaw(standard[key]) }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Partial<Record<FieldKey | 'domain', string>> = {};
    const cleanDomain = domainName.trim().toLowerCase();

    if (!isStandard) {
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(cleanDomain)) {
        next.domain = 'Enter a valid domain, for example abc.com.';
      } else if (isNew && domains.some((d) => d.domain === cleanDomain)) {
        next.domain = 'This domain is already configured.';
      }
    }

    FIELDS.forEach((f) => {
      if (f.kind !== 'number' || (!isStandard && inherit[f.key])) return;
      if (UNLIMITED_SENTINEL_KEYS.includes(f.key) && String(raw[f.key]) === '-1') return;
      const n = Number(raw[f.key]);
      if (raw[f.key] === '' || !Number.isFinite(n) || n < (f.min ?? 0)) {
        next[f.key] = `Min ${f.min ?? 0}`;
      }
    });

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const values = Object.fromEntries(
      FIELDS.map((f): [FieldKey, unknown] => {
        if (!isStandard && inherit[f.key]) return [f.key, null];
        if (f.kind === 'number') return [f.key, Number(raw[f.key])];
        return [f.key, raw[f.key]];
      })
    ) as unknown as Pick<DomainSetting, FieldKey>;

    const payload: DomainInput = {
      ...values,
      id: source.id || undefined,
      domain: isStandard ? '*' : cleanDomain,
      createdFrom: source.createdFrom,
      notes: source.notes,
    };
    saveDomain(payload);
    onSaved();
  };

  const specByKey = (k: FieldKey) => FIELDS.find((f) => f.key === k)!;
  const renderField = (k: FieldKey) => {
    const spec = specByKey(k);
    return (
      <PolicyRow
        key={spec.key}
        spec={spec}
        value={raw[spec.key]}
        inherit={!isStandard && inherit[spec.key]}
        showInherit={!isStandard}
        standardText={formatValue(spec, standard[spec.key])}
        error={errors[spec.key]}
        onValue={(v) => setValue(spec.key, v)}
        onInherit={(on) => setInheritFor(spec.key, on)}
        fieldId={`${formId}-${spec.key}`}
      />
    );
  };

  const effectiveRunMode = !isStandard && inherit.runMode ? standard.runMode : raw.runMode;

  return (
    <form id={formId} onSubmit={submit} noValidate className="space-y-4">
      {isStandard ? (
        <div className="flex items-center gap-2 rounded-md bg-accent-soft/60 px-3 py-2 text-[12px] text-accent">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Applied to every domain unless overridden.
        </div>
      ) : (
        <Field label="Domain" htmlFor={`${formId}-domain`} error={errors.domain}>
          <input
            id={`${formId}-domain`}
            value={domainName}
            onChange={(e) => setDomainName(e.target.value)}
            disabled={!isNew}
            placeholder="abc.com"
            className={`${cls.input} font-mono`}
          />
        </Field>
      )}

      {raw.status === 'BLOCKED' && (isStandard || !inherit.status) && (
        <div className="flex items-center gap-2 rounded-md border border-flag/25 bg-flag-soft px-3 py-2 text-[12px] text-flag">
          <TriangleAlert className="h-3.5 w-3.5 shrink-0" />
          Blocking suspends all non-admin users on this domain.
        </div>
      )}

      {/* Group 1: Access & Permissions */}
      <div className="rounded-lg border border-line bg-canvas/30 p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Access & permissions</div>
        <div className="grid gap-3 sm:grid-cols-2">
          {renderField('status')}
          {renderField('checklistCreationEnabled')}
        </div>
      </div>

      {/* Group 2: Users */}
      <div className="rounded-lg border border-line bg-canvas/30 p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Users</div>
        {renderField('maxUsers')}
      </div>

      {/* Group 3: Projects & checklists */}
      <div className="rounded-lg border border-line bg-canvas/30 p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Projects & checklists</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {renderField('maxProjects')}
          {renderField('maxChecklistsPerProject')}
          {renderField('maxItemsPerChecklist')}
        </div>
      </div>

      {/* Group 4: Runs */}
      <div className="rounded-lg border border-line bg-canvas/30 p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Runs</div>
        <div className="space-y-3">
          {renderField('runMode')}
          {effectiveRunMode !== 'UNLIMITED' && (
            <div className="grid gap-3 sm:grid-cols-3">
              {renderField('dailyLimit')}
              {renderField('weeklyLimit')}
              {renderField('monthlyLimit')}
            </div>
          )}
        </div>
      </div>

      {/* Group 5: Files */}
      <div className="rounded-lg border border-line bg-canvas/30 p-3.5">
        <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Files</div>
        <div className="grid gap-3 sm:grid-cols-2">
          {renderField('maxFilesPerRun')}
          {renderField('maxFileSizeMb')}
        </div>
      </div>
    </form>
  );
};

interface PolicyRowProps {
  spec: FieldSpec;
  value: string | boolean;
  inherit: boolean;
  showInherit: boolean;
  standardText: string;
  error?: string;
  onValue: (v: string | boolean) => void;
  onInherit: (on: boolean) => void;
  fieldId: string;
}

const PolicyRow: React.FC<PolicyRowProps> = ({ spec, value, inherit, showInherit, standardText, error, onValue, onInherit, fieldId }) => {
  const control = (() => {
    if (spec.kind === 'status') {
      return (
        <select id={fieldId} value={String(value)} onChange={(e) => onValue(e.target.value)} className={cls.select}>
          <option value="ALLOWED">Allowed</option>
          <option value="BLOCKED">Blocked</option>
        </select>
      );
    }
    if (spec.kind === 'bool') {
      return (
        <select id={fieldId} value={value ? 'yes' : 'no'} onChange={(e) => onValue(e.target.value === 'yes')} className={cls.select}>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      );
    }
    if (spec.kind === 'mode') {
      return (
        <select id={fieldId} value={String(value)} onChange={(e) => onValue(e.target.value)} className={cls.select}>
          <option value="LIMITED">Limited</option>
          <option value="UNLIMITED">Unlimited</option>
        </select>
      );
    }
    if (UNLIMITED_SENTINEL_KEYS.includes(spec.key)) {
      const isUnlimited = String(value) === '-1';
      const customDefault = UNLIMITED_CUSTOM_DEFAULTS[spec.key] ?? '10';
      return (
        <div className="grid gap-2 sm:grid-cols-[150px_minmax(0,1fr)]">
          <select
            aria-label={`${spec.label} mode`}
            value={isUnlimited ? 'UNLIMITED' : 'CUSTOM'}
            onChange={(e) => onValue(e.target.value === 'UNLIMITED' ? '-1' : customDefault)}
            className={cls.select}
          >
            <option value="CUSTOM">Custom</option>
            <option value="UNLIMITED">Unlimited</option>
          </select>
          {isUnlimited ? (
            <div className="flex h-9 items-center rounded-md border border-line bg-white px-3 text-[13px] text-ink-3">
              {UNLIMITED_MESSAGES[spec.key] ?? 'No limit'}
            </div>
          ) : (
            <div className="relative">
              <input
                id={fieldId}
                type="number"
                min={0}
                inputMode="numeric"
                value={String(value)}
                onChange={(e) => onValue(e.target.value)}
                placeholder={`e.g. ${customDefault}`}
                className={`${cls.input} pr-16 font-mono tabular-nums`}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-4">
                {spec.unit}
              </span>
            </div>
          )}
        </div>
      );
    }
    return (
      <div className="relative">
        <input
          id={fieldId}
          type="number"
          min={spec.min}
          inputMode="numeric"
          value={String(value)}
          onChange={(e) => onValue(e.target.value)}
          className={`${cls.input} pr-14 font-mono tabular-nums`}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-4">{spec.unit}</span>
      </div>
    );
  })();

  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={fieldId} className="truncate text-[12px] font-medium text-ink-2">
          {spec.label}
        </label>
        {showInherit && (
          <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[11px] text-ink-3">
            <input
              type="checkbox"
              checked={inherit}
              onChange={(e) => onInherit(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-line-strong accent-accent"
            />
            Std
          </label>
        )}
      </div>
      {inherit ? (
        <div className="flex h-9 items-center rounded-md border border-dashed border-line-strong bg-white px-2.5 text-[12px] text-ink-3">
          Std: <span className="ml-1 truncate font-mono font-medium text-ink-2">{standardText}</span>
        </div>
      ) : (
        control
      )}
      {error && <p className="mt-1 text-[11px] text-fail">{error}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

const DomainsTab: React.FC = () => {
  const { domains, projects, resetDomainToStandard, deleteDomain } = useApp();
  const std = domains.find((d) => d.domain === '*')!;
  const rows = domains.filter((d) => d.domain !== '*').sort((a, b) => a.domain.localeCompare(b.domain));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState<DomainSetting | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<DomainSetting | null>(null);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const eff = (row: DomainSetting, key: FieldKey) => row[key] ?? std[key];
  const hasOverrides = (row: DomainSetting) => FIELDS.some((f) => row[f.key] !== null);

  const source = editing === 'new' ? blankDomain() : editing;

  return (
    <section className={cls.card}>
      <div className={cls.cardHead}>
        <div>
          <h2 className={cls.cardTitle}>Domain policies</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">
            {rows.length} domains. Fields set to “standard” follow the Standard configuration.
          </p>
        </div>
        <button type="button" className={cls.btnPrimary} onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Add domain
        </button>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No domains yet" description="Domains are added automatically when a new company signs up." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-line bg-canvas/50">
              <tr>
                <th className={cls.th}>Domain</th>
                <th className={cls.th}>Access</th>
                <th className={cls.th}>Run limits</th>
                <th className={cls.th}>Checklists</th>
                <th className={cls.th}>Users</th>
                <th className={cls.th}>Workspace</th>
                <th className={cls.th}>Runs (month)</th>
                <th className={cls.th}>Last activity</th>
                <th className={`${cls.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {paged.map((r) => {
                const unlimited = eff(r, 'runMode') === 'UNLIMITED';
                const status = String(eff(r, 'status'));
                const projectCount = projects.filter(
                  (p) => p.scope === 'DOMAIN' && p.domain?.toLowerCase() === r.domain.toLowerCase()
                ).length;
                return (
                  <tr key={r.id} className="hover:bg-canvas/50">
                    <td className={cls.td}>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-medium text-ink">{r.domain}</span>
                        {r.isNew && (
                          <span className="rounded bg-accent-soft px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-accent">New</span>
                        )}
                      </div>
                      <div className="mt-0.5">
                        {hasOverrides(r) ? (
                          <span className="text-[11px] font-medium text-accent">Custom policy</span>
                        ) : (
                          <span className="text-[11px] text-ink-4">Standard</span>
                        )}
                      </div>
                    </td>
                    <td className={cls.td}>
                      <StatusPill value={status} />
                    </td>
                    <td className={`${cls.td} font-mono text-[12px] tabular-nums`}>
                      {unlimited ? (
                        <span className="font-sans text-[13px] text-ink-2">Unlimited</span>
                      ) : (
                        `${eff(r, 'dailyLimit')}/day · ${eff(r, 'weeklyLimit')}/wk · ${eff(r, 'monthlyLimit')}/mo`
                      )}
                    </td>
                    <td className={cls.td}>{eff(r, 'checklistCreationEnabled') ? 'Allowed' : 'Off'}</td>
                    <td className={`${cls.td} font-mono tabular-nums`}>
                      {r.userCount}
                      <span className="text-ink-4">
                        {' '}
                        / {formatCap(eff(r, 'maxUsers'))}
                      </span>
                    </td>
                    <td className={`${cls.td} font-mono text-[11px] tabular-nums text-ink-2`}>
                      <div>
                        Proj {projectCount}/{formatCap(eff(r, 'maxProjects'))}
                      </div>
                      <div className="text-ink-4">
                        CL/{formatCap(eff(r, 'maxChecklistsPerProject'))} · Itm/
                        {formatCap(eff(r, 'maxItemsPerChecklist'))}
                      </div>
                    </td>
                    <td className={`${cls.td} font-mono tabular-nums`}>{r.runsThisMonth}</td>
                    <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDate(r.lastActivityAt)}</td>
                    <td className={`${cls.td} whitespace-nowrap text-right`}>
                      <button type="button" onClick={() => setEditing(r)} className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      {hasOverrides(r) && (
                        <button
                          type="button"
                          onClick={() => resetDomainToStandard(r.id)}
                          className="mr-3 inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reset
                        </button>
                      )}
                      <button type="button" onClick={() => setToDelete(r)} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-fail">
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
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

      <SlideOver
        open={editing !== null && source !== null}
        onClose={() => setEditing(null)}
        width="lg"
        title={editing === 'new' ? 'Add domain' : `Edit ${source?.domain ?? ''}`}
        description={editing === 'new' ? 'Unset fields follow the Standard configuration.' : 'Turn off “Use standard” to set a custom value.'}
        footer={
          <>
            <button type="button" className={cls.btnSecondary} onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form={`domain-form-${source?.id || 'new'}`} className={cls.btnPrimary}>
              {editing === 'new' ? 'Add domain' : 'Save policy'}
            </button>
          </>
        }
      >
        {source && (
          <DomainForm
            key={source.id || 'new'}
            formId={`domain-form-${source.id || 'new'}`}
            source={source}
            standard={std}
            onSaved={() => setEditing(null)}
          />
        )}
      </SlideOver>

      <ConfirmModal
        open={toDelete !== null}
        tone="danger"
        title={`Delete ${toDelete?.domain ?? ''}?`}
        description="The domain policy is removed. Its users keep their accounts but fall back to the Standard configuration."
        confirmLabel="Delete domain"
        onClose={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) deleteDomain(toDelete.id);
          setToDelete(null);
        }}
      />
    </section>
  );
};

const StandardTab: React.FC = () => {
  const { domains } = useApp();
  const std = domains.find((d) => d.domain === '*')!;
  return (
    <section className={cls.card}>
      <div className={cls.cardHead}>
        <div>
          <h2 className={cls.cardTitle}>Standard configuration (*)</h2>
          <p className="mt-0.5 text-[12px] text-ink-3">Default policy for new and unconfigured domains.</p>
        </div>
        <span className="font-mono text-[12px] text-ink-3">Updated {formatDate(std.lastActivityAt)}</span>
      </div>
      <div className="p-5">
        <DomainForm key="standard" formId="standard-form" source={std} standard={std} isStandard onSaved={() => undefined} />
      </div>
      <div className="flex justify-end border-t border-line px-5 py-3.5">
        <button type="submit" form="standard-form" className={cls.btnPrimary}>
          Save standard configuration
        </button>
      </div>
    </section>
  );
};

const ExceptionsTab: React.FC = () => {
  const { exceptions, addException, deleteException } = useApp();
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalPages = Math.max(1, Math.ceil(exceptions.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = exceptions.slice((safePage - 1) * pageSize, safePage * pageSize);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address.');
      return;
    }
    if (exceptions.some((x) => x.email === value)) {
      setError('This address is already on the list.');
      return;
    }
    if (!reason.trim()) {
      setError('Add a reason so the audit trail explains the exception.');
      return;
    }
    addException(value, reason.trim());
    setEmail('');
    setReason('');
    setError(null);
  };

  return (
    <div className="space-y-6">
      <section className={cls.card}>
        <div className={cls.cardHead}>
          <div>
            <h2 className={cls.cardTitle}>Allow a specific address</h2>
            <p className="mt-0.5 text-[12px] text-ink-3">Exceptions let one address sign up even when its domain is blocked.</p>
          </div>
        </div>
        <form onSubmit={add} className="grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
          <Field label="Work email" htmlFor="exc-email">
            <input id="exc-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={cls.input} />
          </Field>
          <Field label="Reason" htmlFor="exc-reason">
            <input id="exc-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Contract partner engineer" className={cls.input} />
          </Field>
          <button type="submit" className={cls.btnPrimary}>
            <Plus className="h-4 w-4" /> Add exception
          </button>
          {error && (
            <p role="alert" className="text-[13px] text-fail md:col-span-3">
              {error}
            </p>
          )}
        </form>
      </section>

      <section className={cls.card}>
        <div className={cls.cardHead}>
          <h2 className={cls.cardTitle}>Allowed addresses</h2>
          <span className="font-mono text-[12px] text-ink-3">{exceptions.length}</span>
        </div>
        {exceptions.length === 0 ? (
          <EmptyState title="No exceptions" description="Addresses added here bypass a blocked domain." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Email</th>
                  <th className={cls.th}>Reason</th>
                  <th className={cls.th}>Added by</th>
                  <th className={cls.th}>Added</th>
                  <th className={`${cls.th} text-right`}>Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((x) => (
                  <tr key={x.id} className="hover:bg-canvas/50">
                    <td className={`${cls.td} font-mono text-[12px] text-ink`}>{x.email}</td>
                    <td className={cls.td}>{x.reason}</td>
                    <td className={`${cls.td} text-ink-3`}>{x.createdBy}</td>
                    <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDate(x.createdAt)}</td>
                    <td className={`${cls.td} text-right`}>
                      <button type="button" onClick={() => deleteException(x.id)} className="text-[13px] font-medium text-ink-3 hover:text-fail">
                        Remove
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
          total={exceptions.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>
    </div>
  );
};

interface NumericSpec {
  key: keyof PlatformSettings;
  label: string;
  hint: string;
  unit: string;
  min: number;
  max: number;
}

const SECURITY_FIELDS: NumericSpec[] = [
  { key: 'maxFailedLogins', label: 'Failed sign-ins before lockout', hint: 'Counted per account.', unit: 'attempts', min: 3, max: 10 },
  { key: 'lockoutMinutes', label: 'Lockout duration', hint: 'How long the account stays locked.', unit: 'min', min: 1, max: 120 },
  { key: 'verificationLinkHours', label: 'Email verification link validity', hint: 'Only the SHA-256 hash of the token is stored.', unit: 'hours', min: 1, max: 72 },
  { key: 'otpExpiryMinutes', label: 'Password reset OTP validity', hint: 'One-time code sent during forgot-password.', unit: 'min', min: 1, max: 60 },
];

const QUALITY_FIELDS: NumericSpec[] = [
  { key: 'confidenceThreshold', label: 'Confidence threshold', hint: 'Checks below this confidence are flagged for manual review.', unit: '%', min: 50, max: 99 },
  { key: 'jobTimeoutMinutes', label: 'QC job timeout', hint: 'Jobs running longer are failed and the quota is refunded.', unit: 'min', min: 5, max: 240 },
];

const RETENTION_FIELDS: NumericSpec[] = [
  {
    key: 'reportRetentionDays',
    label: 'QC report retention',
    hint: 'Generated QC reports are kept for this period (default 30 days). Uploaded PDFs are not stored.',
    unit: 'days',
    min: 1,
    max: 365,
  },
];

const PlatformTab: React.FC = () => {
  const { platformSettings, updatePlatformSettings } = useApp();
  const [form, setForm] = useState<PlatformSettings>(platformSettings);
  const [errors, setErrors] = useState<Partial<Record<keyof PlatformSettings, string>>>({});
  const dirty = JSON.stringify(form) !== JSON.stringify(platformSettings);

  const setNumber = (key: keyof PlatformSettings, raw: string) => {
    const n = raw === '' ? Number.NaN : Number(raw);
    setForm((prev) => ({ ...prev, [key]: n }));
  };

  const save = () => {
    const next: Partial<Record<keyof PlatformSettings, string>> = {};
    [...SECURITY_FIELDS, ...QUALITY_FIELDS, ...RETENTION_FIELDS].forEach((spec) => {
      const v = form[spec.key] as number;
      if (!Number.isFinite(v) || v < spec.min || v > spec.max) next[spec.key] = `Enter a value from ${spec.min} to ${spec.max}.`;
    });
    if (!form.timezone.trim()) next.timezone = 'Enter an IANA time zone, for example Asia/Kolkata.';
    setErrors(next);
    if (Object.keys(next).length === 0) updatePlatformSettings({ ...form, timezone: form.timezone.trim() });
  };

  const renderNumeric = (specs: NumericSpec[]) =>
    specs.map((spec) => {
      const v = form[spec.key] as number;
      return (
        <Field key={spec.key} label={spec.label} htmlFor={`ps-${spec.key}`} hint={spec.hint} error={errors[spec.key]}>
          <div className="relative">
            <input
              id={`ps-${spec.key}`}
              type="number"
              inputMode="numeric"
              min={spec.min}
              max={spec.max}
              value={Number.isNaN(v) ? '' : v}
              onChange={(e) => setNumber(spec.key, e.target.value)}
              className={`${cls.input} pr-16 font-mono tabular-nums`}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-4">{spec.unit}</span>
          </div>
        </Field>
      );
    });

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <section className={cls.card}>
          <div className={cls.cardHead}>
            <h2 className={cls.cardTitle}>Sign-in & security</h2>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2">{renderNumeric(SECURITY_FIELDS)}</div>
        </section>

        <section className={cls.card}>
          <div className={cls.cardHead}>
            <h2 className={cls.cardTitle}>Quality checks</h2>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2">{renderNumeric(QUALITY_FIELDS)}</div>
        </section>

        <section className={cls.card}>
          <div className={cls.cardHead}>
            <h2 className={cls.cardTitle}>Data & time</h2>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            {renderNumeric(RETENTION_FIELDS)}
            <Field label="Platform time zone" htmlFor="ps-timezone" hint="Quota resets and summaries follow this zone." error={errors.timezone}>
              <input
                id="ps-timezone"
                value={form.timezone}
                onChange={(e) => setForm((prev) => ({ ...prev, timezone: e.target.value }))}
                className={`${cls.input} font-mono`}
              />
            </Field>
          </div>
        </section>
      </div>

      <div className="sticky bottom-4 flex items-center justify-between gap-3 rounded-lg border border-line bg-white px-5 py-3 shadow-pop">
        <span className="text-[13px] text-ink-3">{dirty ? 'You have unsaved platform changes.' : 'All platform rules are saved.'}</span>
        <div className="flex gap-2">
          <button type="button" className={cls.btnSecondary} disabled={!dirty} onClick={() => setForm(platformSettings)}>
            Discard
          </button>
          <button type="button" className={cls.btnPrimary} disabled={!dirty} onClick={save}>
            Save platform rules
          </button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const TABS: Tab[] = ['domains', 'standard', 'exceptions', 'platform'];

export const AdminSettingsPage: React.FC = () => {
  const { domains, exceptions } = useApp();
  const [params] = useSearchParams();
  const requested = params.get('tab') as Tab | null;
  const [tab, setTab] = useState<Tab>(requested && TABS.includes(requested) ? requested : 'domains');

  return (
    <div>
      <PageHeader
        breadcrumb="Policy"
        title="Domains & settings"
        description="Control which companies can sign in, how many runs they get, and platform-wide rules."
      />

      <Tabs
        label="Settings sections"
        value={tab}
        onChange={setTab}
        items={[
          { key: 'domains', label: 'Domains', count: domains.length - 1 },
          { key: 'standard', label: 'Standard configuration' },
          { key: 'exceptions', label: 'Email exceptions', count: exceptions.length },
          { key: 'platform', label: 'Platform rules' },
        ]}
      />

      <div className="mt-6">
        {tab === 'domains' && <DomainsTab />}
        {tab === 'standard' && <StandardTab />}
        {tab === 'exceptions' && <ExceptionsTab />}
        {tab === 'platform' && <PlatformTab />}
      </div>
    </div>
  );
};
